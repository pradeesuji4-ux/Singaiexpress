from django.shortcuts import get_object_or_404
from django.db.models import Q
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Product
from .serializers import ProductSerializer


class ProductView(APIView):

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        products = Product.objects.all()

        search = request.query_params.get("search")

        if search:
            products = products.filter(
                Q(name__icontains=search) |
                Q(description__icontains=search)
            )

        min_price = request.query_params.get("min_price")
        max_price = request.query_params.get("max_price")

        if min_price:
            products = products.filter(price__gte=min_price)

        if max_price:
            products = products.filter(price__lte=max_price)

        in_stock = request.query_params.get("in_stock")

        if in_stock == "true":
            products = products.filter(stock__gt=0)
        elif in_stock == "false":
            products = products.filter(stock=0)

        serializer = ProductSerializer(
            products,
            many=True,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class ProductDetailView(APIView):

    permission_classes = [permissions.AllowAny]

    def get(self, request, pk):
        product = get_object_or_404(Product, pk=pk)

        serializer = ProductSerializer(
            product,
            context={"request": request}
        )

        return Response({
            "success": True,
            "product": serializer.data
        }, status=status.HTTP_200_OK)


class ProductCreateView(APIView):

    permission_classes = [permissions.IsAdminUser]

    def post(self, request):
        serializer = ProductSerializer(
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():
            product = serializer.save()

            return Response({
                "success": True,
                "message": "Product created successfully",
                "product": ProductSerializer(
                    product,
                    context={"request": request}
                ).data
            }, status=status.HTTP_201_CREATED)

        return Response({
            "success": False,
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class ProductDeleteView(APIView):

    permission_classes = [permissions.IsAdminUser]

    def delete(self, request, pk):
        product = get_object_or_404(Product, pk=pk)

        product.delete()

        return Response({
            "success": True,
            "message": "Product deleted successfully"
        }, status=status.HTTP_200_OK)


class ProductEditView(APIView):

    permission_classes = [permissions.IsAdminUser]

    def put(self, request, pk):
        product = get_object_or_404(Product, pk=pk)

        serializer = ProductSerializer(
            product,
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():
            updated_product = serializer.save()

            return Response({
                "success": True,
                "message": "Product updated successfully",
                "product": ProductSerializer(
                    updated_product,
                    context={"request": request}
                ).data
            }, status=status.HTTP_200_OK)

        return Response({
            "success": False,
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, pk):
        product = get_object_or_404(Product, pk=pk)

        serializer = ProductSerializer(
            product,
            data=request.data,
            partial=True,
            context={"request": request}
        )

        if serializer.is_valid():
            updated_product = serializer.save()

            return Response({
                "success": True,
                "message": "Product partially updated successfully",
                "product": ProductSerializer(
                    updated_product,
                    context={"request": request}
                ).data
            }, status=status.HTTP_200_OK)

        return Response({
            "success": False,
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

