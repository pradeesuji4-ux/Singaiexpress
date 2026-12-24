from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from decimal import Decimal
from datetime import timedelta
from django.utils import timezone
from django.contrib.auth.models import User
from django.db.models import Sum
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from account.models import OrderModel, BillingAddress, OrderItem, StoreMembership
from product.models import Product, Category


class IsSuperOrStaff(permissions.BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.is_superuser)

class SuperAdminOverviewView(APIView):
    permission_classes = [IsSuperOrStaff]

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

        status_breakdown = {k: OrderModel.objects.filter(status=k).count() for k in ["pending", "paid", "shipped", "delivered", "cancelled"]}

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
                "is_active": u.is_active,
                "is_superuser": u.is_superuser,
                "is_staff": u.is_staff,
                "orders_count": u_orders.count(),
                "total_spent": float(spent),
                "joined": u.date_joined.strftime("%Y-%m-%d"),
            })

        memberships = []
        for m in StoreMembership.objects.select_related("user").all():
            memberships.append({
                "id": m.id,
                "user_id": m.user.id,
                "username": m.user.username,
                "email": m.user.email,
                "business_type": m.business_type,
                "role": m.role,
                "is_active": m.is_active,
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
                "image": (getattr(p, "image_data", "") or (p.image.url if p.image else "")),
                "is_active": p.is_active,
            })

        eta_map = {"standard": "2 Days Delivery", "daily_needs": "1 Hour Express", "nightbite": "1 Hour Hot Delivery"}
        recent_orders = []
        for o in OrderModel.objects.select_related("user").all().order_by("-created_at")[:80]:
            addr = BillingAddress.objects.filter(user=o.user).first() if o.user else None
            bt = o.business_type or "standard"
            recent_orders.append({
                "id": o.id,
                "business_type": bt,
                "eta": eta_map.get(bt, "2 Days Delivery"),
                "customer_name": o.name,
                "customer_phone": addr.phone_number if addr else "Check Address",
                "address": o.address or (f"{addr.house_no}, {addr.city} - {addr.pin_code}" if addr else "No address"),
                "items": o.ordered_item,
                "total_price": float(o.total_price or 0),
                "status": o.status,
                "paid_status": o.paid_status,
                "payment_reference": o.payment_reference or "Online / Pending",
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
                "total_categories": Category.objects.count(),
            },
            "daily_sales": daily_sales,
            "status_breakdown": status_breakdown,
            "stores": store_stats,
            "users": users_data,
            "memberships": memberships,
            "products": products_data,
            "orders": recent_orders,
        })



from django.core.validators import validate_email
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from .token_security import bump_auth_version
@method_decorator(csrf_exempt, name='dispatch')
class SuperAdminActionView(APIView):
    permission_classes = [IsSuperOrStaff]

    def post(self, request):
        action = request.data.get("action")

        if action == "create_user":
            username = (request.data.get("username") or "").strip()
            email = (request.data.get("email") or "").strip().lower()
            password = request.data.get("password") or ""
            is_staff = request.data.get("is_staff", False)

            if not isinstance(is_staff, bool):
                return Response({"detail": "is_staff must be true or false."}, status=400)

            try:
                User._meta.get_field("username").clean(username, None)
                validate_email(email)
                validate_password(password)
            except DjangoValidationError as exc:
                return Response({"detail": exc.messages}, status=400)

            if User.objects.filter(email__iexact=email).exists():
                return Response({"detail": "A user with this email already exists."}, status=400)
            if User.objects.filter(username__iexact=username).exists():
                return Response({"detail": "Username already taken."}, status=400)

            user = User.objects.create_user(
                username=username, email=email,
                password=password, is_staff=is_staff
            )
            return Response({"detail": f"Created user {user.username} successfully."}, status=201)

        if action == "edit_user":
            target = User.objects.filter(pk=request.data.get("user_id")).first()
            if not target or target.is_superuser:
                return Response({"detail": "User not found or cannot edit SuperAdmin."}, status=404)

            username = (request.data.get("username") or "").strip()
            email = (request.data.get("email") or "").strip().lower()

            try:
                if username:
                    User._meta.get_field("username").clean(username, target)
                    if User.objects.filter(username__iexact=username).exclude(pk=target.pk).exists():
                        return Response({"detail": "Username already taken."}, status=400)
                    target.username = username

                if email:
                    validate_email(email)
                    if User.objects.filter(email__iexact=email).exclude(pk=target.pk).exists():
                        return Response({"detail": "Email already in use."}, status=400)
                    target.email = email
            except DjangoValidationError as exc:
                return Response({"detail": exc.messages}, status=400)

            if not username and not email:
                return Response({"detail": "Provide a username or email to update."}, status=400)

            target.save(update_fields=["username", "email"])
            return Response({"detail": f"Updated user #{target.pk}."})

        if action == "toggle_user_block":
            target = User.objects.filter(pk=request.data.get("user_id")).first()
            if not target or target.is_superuser:
                return Response({"detail": "Cannot block SuperAdmin or invalid user."}, status=400)

            from django.db import transaction
            with transaction.atomic():
                target.is_active = not target.is_active
                target.save(update_fields=["is_active"])
                bump_auth_version(target)

            state = "Active" if target.is_active else "Blocked"
            return Response({"detail": f"User {target.username} is now {state}."})

        if action == "delete_user":
            target = User.objects.filter(pk=request.data.get("user_id")).first()
            if not target or target.is_superuser:
                return Response({"detail": "Cannot delete SuperAdmin or invalid user."}, status=400)
            name = target.username
            target.delete()
            return Response({"detail": f"User {name} deleted permanently."})

        if action == "assign_role":
            email = (request.data.get("email") or "").strip().lower()
            business_type = request.data.get("business_type", "standard")
            role = request.data.get("role", "staff")

            valid_stores = {value for value, _ in StoreMembership.STORE_CHOICES}
            valid_roles = {value for value, _ in StoreMembership.ROLE_CHOICES}

            if business_type not in valid_stores or role not in valid_roles:
                return Response({"detail": "Invalid store type or role."}, status=400)

            target = User.objects.filter(email__iexact=email).first()
            if not target:
                return Response({"detail": "No user found with this email."}, status=404)
            if target.is_superuser:
                return Response({"detail": "SuperAdmin cannot be assigned a store role."}, status=400)

            StoreMembership.objects.update_or_create(
                user=target,
                business_type=business_type,
                defaults={"role": role, "is_active": True},
            )
            return Response({"detail": f"Assigned {role} in {business_type} to {target.username}."})

        if action == "remove_role":
            membership = StoreMembership.objects.filter(
                pk=request.data.get("membership_id")
            ).first()
            if not membership:
                return Response({"detail": "Membership not found."}, status=404)
            membership.delete()
            return Response({"detail": "Role removed."})


        if action == "update_order_status":
            order = OrderModel.objects.filter(pk=request.data.get("order_id")).first()
            new_status = request.data.get("status")
            if not order or new_status not in ("pending", "paid", "shipped", "delivered", "cancelled"):
                return Response({"detail": "Invalid order or status."}, status=400)
            order.status = new_status
            if new_status in ("paid", "shipped", "delivered"):
                order.paid_status = True
            if new_status == "delivered":
                order.is_delivered = True
                order.delivered_at = timezone.now()
            order.save()
            return Response({"detail": f"Order #{order.id} updated to {new_status.upper()}."})

        if action == "delete_product":
            prod = Product.objects.filter(pk=request.data.get("product_id")).first()
            if not prod:
                return Response({"detail": "Product not found."}, status=404)
            pname = prod.name
            prod.delete()
            return Response({"detail": f"Product '{pname}' deleted."})

        return Response({"detail": "Unknown action."}, status=400)
