package com.roninsgate.game;

import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Google Play payments, kept as small as possible. There is one product for each price (price_0099 is $0.99), and the game knows what the money was for.
 * A purchase is "finished" only after the game has handed the goods over. If the app dies before that, the next try at that price finds the paid purchase and uses it.
 */
@CapacitorPlugin(name = "Shop")
public class ShopPlugin extends Plugin implements PurchasesUpdatedListener {

    private BillingClient client;
    private final Map<String, ProductDetails> products = new HashMap<>();
    private PluginCall buying;

    private interface Then { void go(boolean ok); }

    @Override
    public void load() {
        client = BillingClient.newBuilder(getContext()).setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection().build();
    }

    private void connected(Then then) {
        if (client.isReady()) { then.go(true); return; }
        client.startConnection(new BillingClientStateListener() {
            private boolean told = false;
            @Override public void onBillingSetupFinished(BillingResult r) { if (!told) { told = true; then.go(ok(r)); } }
            @Override public void onBillingServiceDisconnected() { if (!told) { told = true; then.go(false); } }
        });
    }

    private static boolean ok(BillingResult r) { return r.getResponseCode() == BillingClient.BillingResponseCode.OK; }

    /** Are the ads in this build real ones? */
    @PluginMethod
    public void info(PluginCall call) {
        JSObject o = new JSObject(); o.put("liveAds", BuildConfig.LIVE_ADS); call.resolve(o);
    }

    /** { ids } -> { prices: { id: "1,99 €" } }, only for products that are switched on in the Play Console */
    @PluginMethod
    public void prices(PluginCall call) {
        List<QueryProductDetailsParams.Product> ask = new ArrayList<>();
        try {
            for (Object id : call.getArray("ids", new JSArray()).toList()) ask.add(QueryProductDetailsParams.Product.newBuilder().setProductId(String.valueOf(id)).setProductType(BillingClient.ProductType.INAPP).build());
        } catch (org.json.JSONException e) { call.reject("ids"); return; }
        if (ask.isEmpty()) { call.reject("ids"); return; }
        connected(on -> {
            if (!on) { call.reject("no store"); return; }
            client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(ask).build(), (r, found) -> {
                if (!ok(r)) { call.reject("no prices " + r.getResponseCode()); return; }
                JSObject prices = new JSObject();
                for (ProductDetails d : found.getProductDetailsList()) {
                    ProductDetails.OneTimePurchaseOfferDetails offer = d.getOneTimePurchaseOfferDetails();
                    if (offer == null) continue;
                    synchronized (products) { products.put(d.getProductId(), d); }
                    prices.put(d.getProductId(), offer.getFormattedPrice());
                }
                JSObject o = new JSObject(); o.put("prices", prices); call.resolve(o);
            });
        });
    }

    /** { id } -> { token } of a purchase that is paid but not finished yet, or { } */
    @PluginMethod
    public void unfinished(PluginCall call) {
        String id = call.getString("id");
        connected(on -> {
            if (!on) { call.reject("no store"); return; }
            client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(), (r, list) -> {
                if (!ok(r)) { call.reject("no list " + r.getResponseCode()); return; }
                JSObject o = new JSObject();
                for (Purchase p : list) if (p.getProducts().contains(id)) tell(o, p);
                call.resolve(o);
            });
        });
    }

    private static void tell(JSObject o, Purchase p) {
        if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) o.put("token", p.getPurchaseToken());
        else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) o.put("pending", true);
    }

    /** { id } -> { token }, { pending: true } when the payment still has to arrive, or { } when the player changed their mind */
    @PluginMethod
    public void buy(PluginCall call) {
        ProductDetails d;
        synchronized (products) { d = products.get(call.getString("id", "")); }
        if (d == null || d.getOneTimePurchaseOfferDetails() == null) { call.reject("no product"); return; }
        BillingFlowParams.ProductDetailsParams.Builder what = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
        String offer = d.getOneTimePurchaseOfferDetails().getOfferToken();
        if (offer != null && !offer.isEmpty()) what.setOfferToken(offer);
        BillingFlowParams params = BillingFlowParams.newBuilder().setProductDetailsParamsList(List.of(what.build())).build();
        getActivity().runOnUiThread(() -> {
            if (buying != null) { call.reject("busy"); return; }
            buying = call;
            BillingResult r = client.launchBillingFlow(getActivity(), params);
            if (!ok(r)) { buying = null; call.reject("not opened " + r.getResponseCode()); }
        });
    }

    @Override
    public void onPurchasesUpdated(BillingResult r, List<Purchase> list) {
        getActivity().runOnUiThread(() -> {
            PluginCall call = buying; buying = null;
            if (call == null) return; // paid later, outside the shop: unfinished() finds it
            if (r.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) { call.resolve(new JSObject()); return; }
            if (!ok(r) || list == null) { call.reject("failed " + r.getResponseCode()); return; }
            JSObject o = new JSObject();
            for (Purchase p : list) if (p.getProducts().contains(call.getString("id"))) tell(o, p);
            call.resolve(o);
        });
    }

    /** { token }: the goods are handed over. Google then keeps the payment, and the same price can be bought again */
    @PluginMethod
    public void finish(PluginCall call) {
        String token = call.getString("token", "");
        if (token.isEmpty()) { call.reject("token"); return; }
        connected(on -> {
            if (!on) { call.reject("no store"); return; }
            client.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(token).build(), (r, t) -> { if (ok(r)) call.resolve(); else call.reject("not finished " + r.getResponseCode()); });
        });
    }
}
