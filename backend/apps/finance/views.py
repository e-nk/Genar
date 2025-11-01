from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q, Count
from django.core.cache import cache
from .models import (
    Currency,
    PaymentMethod,
    AccountCategory,
    Account,
    BranchFinanceSettings
)
from .serializers import (
    CurrencySerializer,
    PaymentMethodSerializer,
    AccountCategorySerializer,
    AccountSerializer,
    BranchFinanceSettingsSerializer
)


class CurrencyViewSet(viewsets.ModelViewSet):
    """ViewSet for Currency operations."""
    
    serializer_class = CurrencySerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get all currencies."""
        return Currency.objects.all()
    
    @action(detail=False, methods=['get'])
    def active(self, request):
        """Get only active currencies."""
        currencies = Currency.objects.filter(is_active=True)
        serializer = self.get_serializer(currencies, many=True)
        return Response(serializer.data)


class PaymentMethodViewSet(viewsets.ModelViewSet):
    """ViewSet for Payment Method operations."""
    
    serializer_class = PaymentMethodSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get payment methods for current branch."""
        if hasattr(self.request, 'active_branch'):
            return PaymentMethod.objects.filter(
                branch=self.request.active_branch
            ).order_by('name')
        return PaymentMethod.objects.none()
    
    def perform_create(self, serializer):
        """Set branch when creating payment method."""
        serializer.save(branch=self.request.active_branch)
    
    @action(detail=False, methods=['get'])
    def active(self, request):
        """Get only active payment methods."""
        methods = self.get_queryset().filter(is_active=True)
        serializer = self.get_serializer(methods, many=True)
        return Response(serializer.data)
    
    def destroy(self, request, *args, **kwargs):
        """Prevent deletion of system payment methods."""
        instance = self.get_object()
        if instance.is_system:
            return Response(
                {'error': 'Cannot delete system payment methods.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        return super().destroy(request, *args, **kwargs)


class AccountCategoryViewSet(viewsets.ModelViewSet):
    """ViewSet for Account Category operations."""
    
    serializer_class = AccountCategorySerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get categories for current branch."""
        if hasattr(self.request, 'active_branch'):
            return AccountCategory.objects.filter(
                branch=self.request.active_branch
            ).annotate(
                accounts_count=Count('accounts')
            ).order_by('name')
        return AccountCategory.objects.none()
    
    def perform_create(self, serializer):
        """Set branch when creating category."""
        serializer.save(branch=self.request.active_branch)


class AccountViewSet(viewsets.ModelViewSet):
    """ViewSet for Account (Chart of Accounts) operations."""
    
    serializer_class = AccountSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get accounts for current branch with filters."""
        if not hasattr(self.request, 'active_branch'):
            return Account.objects.none()
        
        queryset = Account.objects.filter(
            branch=self.request.active_branch
        ).select_related(
            'category', 'branch', 'created_by'
        ).order_by('code')
        
        # Filter by account type
        account_type = self.request.query_params.get('account_type')
        if account_type:
            queryset = queryset.filter(account_type=account_type)
        
        # Filter by category
        category_id = self.request.query_params.get('category')
        if category_id:
            queryset = queryset.filter(category_id=category_id)
        
        # Filter by status
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        # Search
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(code__icontains=search) |
                Q(name__icontains=search) |
                Q(description__icontains=search)
            )
        
        return queryset
    
    def perform_create(self, serializer):
        """Set branch and creator when creating account."""
        serializer.save(
            branch=self.request.active_branch,
            created_by=self.request.user
        )
    
    @action(detail=False, methods=['get'])
    def by_type(self, request):
        """Get accounts grouped by type."""
        accounts = self.get_queryset()
        
        grouped = {
            'assets': AccountSerializer(
                accounts.filter(account_type='asset'), 
                many=True, 
                context={'request': request}
            ).data,
            'liabilities': AccountSerializer(
                accounts.filter(account_type='liability'), 
                many=True, 
                context={'request': request}
            ).data,
            'equity': AccountSerializer(
                accounts.filter(account_type='equity'), 
                many=True, 
                context={'request': request}
            ).data,
            'income': AccountSerializer(
                accounts.filter(account_type='income'), 
                many=True, 
                context={'request': request}
            ).data,
            'expenses': AccountSerializer(
                accounts.filter(account_type='expense'), 
                many=True, 
                context={'request': request}
            ).data,
        }
        
        return Response(grouped)
    
    def destroy(self, request, *args, **kwargs):
        """Prevent deletion of system accounts."""
        instance = self.get_object()
        if instance.is_system:
            return Response(
                {'error': 'Cannot delete system accounts.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        return super().destroy(request, *args, **kwargs)


class BranchFinanceSettingsViewSet(viewsets.ModelViewSet):  # Changed from ReadOnlyModelViewSet
    """
    ViewSet for managing branch finance settings.
    Supports both read and write operations for initial setup.
    """
    serializer_class = BranchFinanceSettingsSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filter settings by current branch"""
        user = self.request.user
        branch_id = self.request.session.get('branch_id') or cache.get(f'user_{user.id}_branch')
        
        if not branch_id:
            return BranchFinanceSettings.objects.none()
            
        return BranchFinanceSettings.objects.filter(
            branch_id=branch_id
        ).select_related('currency', 'branch')
    
    def list(self, request, *args, **kwargs):
        """
        Get finance settings for current branch.
        Returns single object or 404 if not configured.
        """
        queryset = self.get_queryset()
        settings = queryset.first()
        
        if not settings:
            return Response(
                {'error': 'Finance settings not configured for this branch'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = self.get_serializer(settings)
        return Response(serializer.data)
    
    def create(self, request, *args, **kwargs):
        """
        Create initial finance settings for the branch.
        Only allowed if settings don't exist yet.
        """
        user = request.user
        branch_id = request.session.get('branch_id') or cache.get(f'user_{user.id}_branch')
        
        if not branch_id:
            return Response(
                {'error': 'No branch context available'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check if settings already exist
        if BranchFinanceSettings.objects.filter(branch_id=branch_id).exists():
            return Response(
                {'error': 'Finance settings already exist for this branch'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Create settings
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Set the branch from context
        serializer.save(branch_id=branch_id)
        
        logger.info(f"Finance settings created for branch {branch_id} by user {user.email}")
        
        headers = self.get_success_headers(serializer.data)
        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
            headers=headers
        )
    
    def update(self, request, *args, **kwargs):
        """Update finance settings"""
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        
        # Don't allow changing branch
        if 'branch' in request.data:
            return Response(
                {'error': 'Cannot change branch for finance settings'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        
        logger.info(f"Finance settings updated for branch {instance.branch_id} by user {request.user.email}")
        
        return Response(serializer.data)
    
    def destroy(self, request, *args, **kwargs):
        """Prevent deletion of finance settings"""
        return Response(
            {'error': 'Finance settings cannot be deleted'},
            status=status.HTTP_400_BAD_REQUEST
        )