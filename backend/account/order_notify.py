import os
import requests

_SESSION = requests.Session()

def send_order_alert_emails(order, customer_email=""):
    api_key = os.environ.get("BREVO_API_KEY", "").strip()
    sender_email = os.environ.get("DEFAULT_FROM_EMAIL", "pradeepsivakumar004@gmail.com").strip()
    admin_email = "pradeepsivakumar004@gmail.com"
    if not api_key:
        return

    store_names = {
        "standard": "ShopVerse Marketplace (24/7)",
        "daily_needs": "SingaiExpress Daily Needs (8 AM - 8 PM)",
        "nightbite": "NightBite Cravings (4 PM - 10 PM)",
    }
    store_label = store_names.get(order.business_type or "standard", "ShopVerse Store")

    # 1. Instant Alert to SuperAdmin (You!)
    admin_html = f"""
    <div style="font-family:sans-serif;max-width:520px;margin:auto;border:1px solid #e2e8f0;border-radius:16px;padding:24px;">
      <h2 style="color:#4f46e5;margin-top:0;">🔔 New Order #{order.id} — {store_label}</h2>
      <p><strong>Customer:</strong> {order.name}</p>
      <p><strong>Amount Paid:</strong> ₹{order.total_price}</p>
      <p><strong>Items:</strong> {order.ordered_item}</p>
      <p><strong>Delivery Address:</strong> {order.address or 'See Order Details'}</p>
      <p style="color:#059669;font-weight:bold;">Open SuperAdmin Dashboard to update delivery status!</p>
    </div>
    """
    try:
        _SESSION.post(
            "https://brevo.com/v3/smtp/email",
            headers={"api-key": api_key, "Content-Type": "application/json"},
            json={
                "sender": {"name": "SingaiExpress Orders", "email": sender_email},
                "to": [{"email": admin_email}],
                "subject": f"🔔 New Order #{order.id} (₹{order.total_price}) - {store_label}",
                "htmlContent": admin_html,
            },
            timeout=6,
        )
    except Exception:
        pass
