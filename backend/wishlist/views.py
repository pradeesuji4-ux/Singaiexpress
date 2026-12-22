from django.shortcuts import get_object_or_404

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from product.models import Product
from product.serializers import ProductSerializer
from .models import WishlistItem


class WishlistView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        items = WishlistItem.objects.filter(
            user=request.user,
            product__is_active=True,
        ).select_related("product", "product__category")

        products = [item.product for item in items]

        serializer = ProductSerializer(
            products,
            many=True,
            context={"request": request},
        )

        return Response({
            "success": True,
            "count": len(products),
            "products": serializer.data,
        })

    def post(self, request):
        product_id = (request.data.get("product_id") or request.data.get("id"))

        if product_id is None:
            return Response(
                {
                    "success": False,
                    "message": "product_id is required.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            product_id = int(product_id)
            if product_id <= 0:
                raise ValueError
        except (TypeError, ValueError):
            return Response(
                {
                    "success": False,
                    "message": "Invalid product ID.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        product = get_object_or_404(
            Product,
            pk=product_id,
            is_active=True,
        )

        item, created = WishlistItem.objects.get_or_create(
            user=request.user,
            product=product,
        )

        return Response(
            {
                "success": True,
                "created": created,
                "message": (
                    "Product added to wishlist."
                    if created
                    else "Product already exists in wishlist."
                ),
                "product_id": product.id,
            },
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            ),
        )


class WishlistRemoveView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, product_id):
        item = WishlistItem.objects.filter(
            user=request.user,
            product_id=product_id,
        ).first()

        if item is None:
            return Response(
                {
                    "success": False,
                    "message": "Wishlist item not found.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        item.delete()

        return Response(
            {
                "success": True,
                "message": "Product removed from wishlist.",
            },
            status=status.HTTP_200_OK,
        )
