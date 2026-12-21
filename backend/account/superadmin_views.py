from decimal import Decimal
from datetime import timedelta
from django.utils import timezone
from django.contrib.auth.models import User
from django.db.models import Sum
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from account.models import OrderModel, BillingAddress, OrderItem
from product.models import Product


class SuperAdminOverviewView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        stores = ["standard", "daily_needs", "nightbite"]
        store_labels = {
            "standard": "ShopVerse Marketplace (24/7)",
            "daily_needs": "SingaiExpress Daily Needs (8 AM - 8 PM)",
            "nightbite": "NightBite Cravings (4 PM - 10 PM)",
        }

        store_stats = []
        total_revenue = Decimal("0.00")
        total_cost = Decimal("0.00")

        for st in stores:
            orders_qs = OrderModel.objects.filter(business_type=st).exclude(status="cancelled")
            rev = orders_qs.aggregate(s=Sum("total_price"))["s"] or Decimal("0.00")
            cnt = orders_qs.count()

            prods = Product.objects.filter(business_type=st)
            st_cost = sum((p.total_cost * p.stock for p in prods), Decimal("0.00"))
            sold_cost = Decimal("0.00")
            for item in OrderItem.objects.filter(order__in=orders_qs, product__isnull=False).select_related("product"):
                sold_cost += item.product.total_cost * item.quantity

            st_profit = rev - sold_cost
            total_revenue += rev
            total_cost += sold_cost

            store_stats.append({
                "business_type": st,
                "name": store_labels[st],
                "orders_count": cnt,
                "products_count": prods.count(),
                "low_stock_count": prods.filter(stock__lte=5).count(),
                "revenue": float(rev),
                "cost": float(sold_cost),
                "profit": float(st_profit),
                "inventory_value": float(st_cost),
            })

        other_rev = OrderModel.objects.filter(business_type__isnull=True).exclude(status="cancelled").aggregate(s=Sum("total_price"))["s"] or Decimal("0.00")
        total_revenue += other_rev

        paid_orders = OrderModel.objects.filter(paid_status=True).exclude(status="cancelled")
        settled_amount = paid_orders.aggregate(s=Sum("total_price"))["s"] or Decimal("0.00")
        pending_amount = OrderModel.objects.filter(paid_status=False).exclude(status="cancelled").aggregate(s=Sum("total_price"))["s"] or Decimal("0.00")
        cancelled_refunds = OrderModel.objects.filter(status="cancelled").aggregate(s=Sum("total_price"))["s"] or Decimal("0.00")

        # 7-Day Daily Sales Trend for Visual Bar Chart
        today = timezone.localdate()
        daily_sales = []
        for i in range(6, -1, -1):
            day = today - timedelta(days=i)
            day_orders = OrderModel.objects.filter(created_at__date=day).exclude(status="cancelled")
            day_rev = day_orders.aggregate(s=Sum("total_price"))["s"] or Decimal("0.00")
            daily_sales.append({
                "date": day.strftime("%d %b"),
                "revenue": float(day_rev),
                "orders": day_orders.count(),
            })

        status_breakdown = {}
        for s_key in ["pending", "paid", "shipped", "delivered", "cancelled"]:
            status_breakdown[s_key] = OrderModel.objects.filter(status=s_key).count()

        users_data = []
        for u in User.objects.all().order_by("-date_joined")[:150]:
            addr = BillingAddress.objects.filter(user=u).first()
            u_orders = OrderModel.objects.filter(user=u).exclude(status="cancelled")
            spent = u_orders.aggregate(s=Sum("total_price"))["s"] or Decimal("0.00")
            users_data.append({
                "id": u.id,
                "username": u.username,
                "email": u.email,
                "phone": addr.phone_number if addr else "Not added",
                "city": f"{addr.city}, {addr.state}" if addr else "—",
                "is_superuser": u.is_superuser,
                "is_staff": u.is_staff,
                "orders_count": u_orders.count(),
                "total_spent": float(spent),
                "joined": u.date_joined.strftime("%Y-%m-%d"),
            })

        products_data = []
        for p in Product.objects.select_related("category").all().order_by("-created_at")[:200]:
            products_data.append({
                "id": p.id,
                "business_type": p.business_type,
                "category_name": p.category.name if p.category else "General",
                "name": p.name,
                "price": float(p.price),
                "total_cost": float(p.total_cost),
                "profit": float(p.profit),
                "stock": p.stock,
                "is_active": p.is_active,
            })

        recent_orders = []
        for o in OrderModel.objects.all().order_by("-created_at")[:80]:
            recent_orders.append({
                "id": o.id,
                "business_type": o.business_type or "standard",
                "customer_name": o.name,
                "items": o.ordered_item,
                "total_price": float(o.total_price or 0),
                "status": o.status,
                "paid_status": o.paid_status,
                "payment_reference": o.payment_reference or "COD / Pending",
                "created_at": o.created_at.strftime("%Y-%m-%d %H:%M"),
            })

        return Response({
            "summary": {
                "total_revenue": float(total_revenue),
                "settled_transfers": float(settled_amount),
                "pending_transfers": float(pending_amount),
                "refunded_amount": float(cancelled_refunds),
                "total_cost": float(total_cost),
                "net_profit": float(settled_amount - total_cost),
                "total_users": User.objects.count(),
                "total_orders": OrderModel.objects.count(),
                "total_products": Product.objects.count(),
            },
            "daily_sales": daily_sales,
            "status_breakdown": status_breakdown,
            "stores": store_stats,
            "users": users_data,
            "products": products_data,
            "orders": recent_orders,
        })
