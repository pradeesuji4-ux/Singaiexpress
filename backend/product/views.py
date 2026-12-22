from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from decimal import Decimal, InvalidOperation

from django.db.models import Q
from django.shortcuts import get_object_or_404

from rest_framework import generics, permissions, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Product, Category
from .serializers import ProductSerializer, CategorySerializer, ProductCostSerializer
from account.permissions import (
    CanManageProducts,
    CanManageCosts,
    can_manage_store,
    VALID_STORE_TYPES,
)



# ==================================================
# PRODUCT PAGINATION
# ==================================================

class ProductPagination(PageNumberPagination):

    page_size = 10

    page_size_query_param = "page_size"

    max_page_size = 50


# ==================================================
# PRODUCT LIST / SEARCH / FILTER / SORT
# ==================================================

class ProductView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        try:
            from django.db import connection
            with connection.cursor() as cur:
                cur.execute("ALTER TABLE product_product ADD COLUMN IF NOT EXISTS image_data TEXT NOT NULL DEFAULT '';")
        except Exception:
            pass
        b_type = (request.query_params.get("business_type") or "").strip()
        cat_slug = (request.query_params.get("category") or "").strip()
        qs = Product.objects.select_related("category").all().order_by("-created_at")
        if b_type in ("standard", "daily_needs", "nightbite"):
            qs = qs.filter(business_type=b_type)
        if cat_slug:
            qs = qs.filter(category__slug=cat_slug)
        serializer = ProductSerializer(qs, many=True, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class ProductDetailView(APIView):
    permission_classes = [permissions.AllowAny]

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):

        product = get_object_or_404(
            Product,
            pk=pk,
            is_active=True
        )

        serializer = ProductSerializer(
            product,
            context={"request": request}
        )

        return Response(
            {
                "success": True,
                "product": serializer.data
            },
            status=status.HTTP_200_OK
        )


# ==================================================
# CREATE PRODUCT
# ==================================================

def _save_uploaded_image_to_db(request, updated_product):
    import base64
    from django.db import connection
    with connection.cursor() as cur:
        cur.execute("ALTER TABLE product_product ADD COLUMN IF NOT EXISTS image_data TEXT NOT NULL DEFAULT '';")

    b64_str = str(request.data.get("image_data", "") or "").strip()
    if not b64_str.startswith("data:image"):
        img_file = request.FILES.get("image")
        if img_file:
            img_file.seek(0)
            raw = img_file.read()
            ctype = getattr(img_file, "content_type", "image/jpeg") or "image/jpeg"
            b64_str = f"data:{ctype};base64,{base64.b64encode(raw).decode('ascii')}"

    if b64_str.startswith("data:image"):
        product.image_data = b64_str
        product.save(update_fields=["image_data"])
        with connection.cursor() as cur:
            cur.execute("UPDATE product_product SET image_data = %s WHERE id = %s;", [b64_str, product.id])


class ProductCreateView(APIView):
    permission_classes = [CanManageProducts]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):

        serializer = ProductSerializer(
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():
            business_type = serializer.validated_data.get(
                "business_type", "standard"
            )

            if not can_manage_store(request.user, business_type):
                return Response(
                    {"success": False, "detail": "You do not manage this store."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            try:
                product = serializer.save()
                _save_uploaded_image_to_db(request, updated_product)
            except Exception:
                import logging
                logging.getLogger(__name__).exception(
                    "Product creation failed."
                )
                return Response(
                    {"success": False, "detail": "Could not create product."},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

            return Response(
                {
                    "success": True,
                    "message": "Product created successfully.",
                    "product": ProductSerializer(
                        product,
                        context={"request": request}
                    ).data
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )


# ==================================================
# UPDATE PRODUCT
# ==================================================

class ProductEditView(APIView):
    permission_classes = [CanManageProducts]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def put(self, request, pk):
        from django.db import connection
        with connection.cursor() as cur:
            cur.execute("ALTER TABLE product_product DROP COLUMN IF EXISTS image_url;"); cur.execute("ALTER TABLE product_product ADD COLUMN IF NOT EXISTS image_data TEXT NOT NULL DEFAULT '';"); cur.execute("ALTER TABLE product_product ADD COLUMN IF NOT EXISTS image_data TEXT NOT NULL DEFAULT '';")

        product = get_object_or_404(Product, pk=pk)

        if not can_manage_store(request.user, product.business_type):
            return Response(
                {"success": False, "detail": "You do not manage this store."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ProductSerializer(
            product,
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():
            target_store = serializer.validated_data.get(
                "business_type", product.business_type
            )

            if not can_manage_store(request.user, target_store):
                return Response(
                    {"success": False, "detail": "You cannot move products into this store."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            updated_product = serializer.save()
            _save_uploaded_image_to_db(request, updated_product)

            return Response(
                {
                    "success": True,
                    "message": "Product updated successfully.",
                    "product": ProductSerializer(
                        updated_product,
                        context={"request": request}
                    ).data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request, pk):

        product = get_object_or_404(Product, pk=pk)

        if not can_manage_store(request.user, product.business_type):
            return Response(
                {"success": False, "detail": "You do not manage this store."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ProductSerializer(
            product,
            data=request.data,
            partial=True,
            context={"request": request}
        )

        if serializer.is_valid():
            target_store = serializer.validated_data.get(
                "business_type", product.business_type
            )

            if not can_manage_store(request.user, target_store):
                return Response(
                    {"success": False, "detail": "You cannot move products into this store."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            updated_product = serializer.save()
            _save_uploaded_image_to_db(request, updated_product)

            return Response(
                {
                    "success": True,
                    "message": "Product partially updated successfully.",
                    "product": ProductSerializer(
                        updated_product,
                        context={"request": request}
                    ).data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )


# ==================================================
# DELETE PRODUCT
# ==================================================

class ProductDeleteView(APIView):

    permission_classes = [CanManageProducts]

    def delete(self, request, pk):

        product = get_object_or_404(Product, pk=pk)

        if not can_manage_store(request.user, product.business_type):
            return Response(
                {"success": False, "detail": "You do not manage this store."},
                status=status.HTTP_403_FORBIDDEN,
            )

        product.delete()

        return Response(
            {
                "success": True,
                "message": "Product deleted successfully."
            },
            status=status.HTTP_200_OK
        )



# ==================================================
# CATEGORY LIST API
# ==================================================
class CategoryListView(APIView):
    permission_classes = [permissions.AllowAny]
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        categories = Category.objects.filter(
            is_active=True
        )

        business_type = request.query_params.get("business_type")

        allowed_business_types = [
            "daily_needs",
            "nightbite",
            "standard",
        ]

        if business_type:
            if business_type not in allowed_business_types:
                return Response(
                    {
                        "success": False,
                        "message": "Invalid business type.",
                        "allowed_business_types": allowed_business_types,
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            categories = categories.filter(
                business_type=business_type
            )

        categories = categories.order_by(
            "sort_order",
            "name",
        )

        serializer = CategorySerializer(
            categories,
            many=True,
        )

        return Response(serializer.data)


# ==================================================
# ADMIN-ONLY PRODUCT COST MANAGEMENT
# ==================================================

class ProductCostListView(APIView):

    permission_classes = [CanManageCosts]

    def get(self, request):

        products = Product.objects.all().order_by("id")

        business_type = request.query_params.get("business_type")

        if business_type and business_type not in VALID_STORE_TYPES:
            return Response(
                {"success": False, "message": "Invalid business type."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not request.user.is_superuser and not business_type:
            return Response(
                {
                    "success": False,
                    "message": "business_type is required for store cost access.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if business_type:
            if not can_manage_store(request.user, business_type):
                return Response(
                    {"success": False, "detail": "You do not manage this store."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            products = products.filter(business_type=business_type)

        serializer = ProductCostSerializer(
            products,
            many=True
        )

        return Response({
            "success": True,
            "count": products.count(),
            "products": serializer.data
        })


class ProductCostDetailView(APIView):

    permission_classes = [CanManageCosts]

    def get(self, request, pk):

        product = get_object_or_404(Product, pk=pk)

        if not can_manage_store(request.user, product.business_type):
            return Response(
                {"success": False, "detail": "You do not manage this store."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ProductCostSerializer(product)

        return Response({
            "success": True,
            "product": serializer.data
        })

    def patch(self, request, pk):

        product = get_object_or_404(Product, pk=pk)

        if not can_manage_store(request.user, product.business_type):
            return Response(
                {"success": False, "detail": "You do not manage this store."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ProductCostSerializer(
            product,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():

            updated_product = serializer.save()
            _save_uploaded_image_to_db(request, updated_product)

            return Response({
                "success": True,
                "message": "Product costs updated successfully.",
                "product": ProductCostSerializer(updated_product).data
            })

        return Response({
            "success": False,
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class ProductPhotoUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        user = request.user
        if not (getattr(user, "is_superuser", False) or getattr(user, "is_staff", False)):
            return Response({"detail": "Admin access required."}, status=status.HTTP_403_FORBIDDEN)
        product = get_object_or_404(Product, id=pk)
        saved = _save_uploaded_image_to_db(request, product)
        if not saved:
            return Response({"detail": "No valid image provided."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"success": True, "id": product.id, "image": product.image_data}, status=status.HTTP_200_OK)
