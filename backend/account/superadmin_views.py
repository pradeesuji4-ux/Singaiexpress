from decimal import Decimal
from django.contrib.auth.models import User
from django.db.models import Sum, Count, Q
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from account.models import OrderModel, BillingAddress, StripeModel, StoreMembership
from product.models import Product, Category


class SuperAdminOverviewView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        # 1. Store-wise Revenue, Orders & Costs
        stores = ["standard", "daily_needs", "nightbite"]
        store_labels = {
            "standard": "ShopVerse Marketplace (24 Hours)",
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
            total_revenue += rev
            total_cost += st_cost

            store_stats.append({
                "business_type": st,
                "name": store_labels[st],
                "orders_count": cnt,
                "products_count": prods.count(),
                "revenue": str(rev),
                "inventory_cost": str(st_cost),
            })

        # Unassigned / legacy orders revenue
        other_rev = OrderModel.objects.filter(business_type__isnull=True).exclude(status="cancelled").aggregate(s=Sum("total_price"))["s"] or Decimal("0.00")
        total_revenue += other_rev

        paid_orders = OrderModel.objects.filter(paid_status=True).exclude(status="cancelled")
        settled_amount = paid_orders.aggregate(s=Sum("total_price"))["s"] or Decimal("0.00")
        cancelled_refunds = OrderModel.objects.filter(status="cancelled").aggregate(s=Sum("total_price"))["s"] or Decimal("0.00")

        # 2. Customers Directory (Name, Email, Phone from BillingAddress, Orders Count, Total Spent)
        users_data = []
        for u in User.objects.all().order_by("-date_joined")[:100]:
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
                "total_spent": str(spent),
                "joined": u.date_joined.strftime("%Y-%m-%d"),
            })

        # 3. All Products across all 3 stores (with cost & profit breakdown)
        products_data = []
        for p in Product.objects.select_related("category").all().order_by("-created_at")[:150]:
            products_data.append({
                "id": p.id,
                "business_type": p.business_type,
                "category_name": p.category.name if p.category else "General",
                "name": p.name,
                "price": str(p.price),
                "cost_price": str(p.cost_price),
                "packaging_cost": str(p.packaging_cost),
                "other_cost": str(p.other_cost),
                "profit": str(p.profit),
                "stock": p.stock,
                "is_active": p.is_active,
            })

        # 4. Recent Orders & Money Transfers
        recent_orders = []
        for o in OrderModel.objects.all().order_by("-created_at")[:50]:
            recent_orders.append({
                "id": o.id,
                "business_type": o.business_type or "standard",
                "customer_name": o.name,
                "items": o.ordered_item,
                "total_price": str(o.total_price or "0.00"),
                "status": o.status,
                "paid_status": o.paid_status,
                "payment_reference": o.payment_reference or "—",
                "created_at": o.created_at.strftime("%Y-%m-%d %H:%M"),
            })

        return Response({
            "summary": {
                "total_revenue": str(total_revenue),
                "settled_transfers": str(settled_amount),
                "refunded_amount": str(cancelled_refunds),
                "total_inventory_cost": str(total_cost),
                "estimated_net_profit": str(settled_amount - total_cost),
                "total_users": User.objects.count(),
                "total_orders": OrderModel.objects.count(),
                "total_products": Product.objects.count(),
            },
            "stores": store_stats,
            "users": users_data,
            "products": products_data,
            "orders": recent_orders,
        })
