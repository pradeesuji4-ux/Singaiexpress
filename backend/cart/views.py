from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from product.models import Product
from .models import Cart, CartItem
from .serializers import CartSerializer


def get_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


class CartView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(CartSerializer(get_cart(request.user)).data)

    def delete(self, request):
        get_cart(request.user).items.all().delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CartAddView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            product_id = int(request.data.get("product"))
            qty = int(request.data.get("quantity", 1))
        except (TypeError, ValueError):
            return Response({"error": "Invalid product or quantity"}, status=400)
        if qty < 1:
            return Response({"error": "Quantity must be at least 1"}, status=400)

        try:
            product = Product.objects.get(pk=product_id, is_active=True)
        except Product.DoesNotExist:
            return Response({"error": "Product not found"}, status=404)

        cart = get_cart(request.user)

        other_store = cart.items.exclude(
            product__business_type=product.business_type
        ).exists()
        if other_store:
            return Response(
                {"error": "Cart has items from another store. Clear it or checkout first."},
                status=400,
            )

        item, _ = CartItem.objects.get_or_create(cart=cart, product=product, defaults={"quantity": 0})
        new_qty = item.quantity + qty
        if new_qty > 20:
            if item.quantity == 0:
                item.delete()
            return Response({"error": "Maximum 20 per product"}, status=400)
        if new_qty > product.stock:
            if item.quantity == 0:
                item.delete()
            return Response({"error": f"Only {product.stock} in stock"}, status=400)
        item.quantity = new_qty
        item.save()
        return Response(CartSerializer(cart).data, status=201)


class CartItemView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, item_id):
        cart = get_cart(request.user)
        try:
            item = cart.items.select_related("product").get(pk=item_id)
        except CartItem.DoesNotExist:
            return Response({"error": "Item not found"}, status=404)
        try:
            qty = int(request.data.get("quantity"))
        except (TypeError, ValueError):
            return Response({"error": "Invalid quantity"}, status=400)
        if qty < 1:
            return Response({"error": "Quantity must be at least 1"}, status=400)
        if qty > item.product.stock:
            return Response({"error": f"Only {item.product.stock} in stock"}, status=400)
        item.quantity = qty
        item.save()
        return Response(CartSerializer(cart).data)

    def delete(self, request, item_id):
        cart = get_cart(request.user)
        cart.items.filter(pk=item_id).delete()
        return Response(CartSerializer(cart).data)
