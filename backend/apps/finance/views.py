from django.forms import ValidationError
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q, Count, Sum
from django.core.cache import cache
from .models import (
    AcademicSession,
    Currency,
    FeeItem,
    FeeStructure,
    FeeStructureOptionalItem,
    OptionalFeeItem,
    PaymentMethod,
    AccountCategory,
    Account,
    BranchFinanceSettings,
    AccountType,
    StudentOptionalFee
)
from .serializers import (
    AcademicSessionSerializer,
    CurrencySerializer,
    FeeItemSerializer,
    FeeStructureOptionalItemSerializer,
    FeeStructureSerializer,
    OptionalFeeItemSerializer,
    PaymentMethodSerializer,
    AccountCategorySerializer,
    AccountSerializer,
    BranchFinanceSettingsSerializer,
    AccountTypeSerializer,
    StudentOptionalFeeSerializer,
)


import logging

logger = logging.getLogger(__name__)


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
        
class AccountTypeViewSet(viewsets.ModelViewSet):
    """ViewSet for AccountType operations."""
    
    serializer_class = AccountTypeSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get account types for current branch."""
        if not hasattr(self.request, 'active_branch'):
            return AccountType.objects.none()
        
        queryset = AccountType.objects.filter(
            Q(branch=self.request.active_branch) | Q(branch__isnull=True)
        ).prefetch_related('accounts').order_by('category', 'name')
        
        # Filter by category
        category = self.request.query_params.get('category')
        if category:
            queryset = queryset.filter(category=category)
        
        # Filter by status
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        return queryset
    
    def perform_create(self, serializer):
        """Set branch when creating account type."""
        serializer.save(branch=self.request.active_branch)
    
    def destroy(self, request, *args, **kwargs):
        """Prevent deletion of system account types and types with accounts."""
        instance = self.get_object()
        
        if instance.is_system:
            return Response(
                {'error': 'Cannot delete system account types.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if instance.accounts.exists():
            return Response(
                {'error': f'Cannot delete account type with {instance.accounts.count()} accounts.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        return super().destroy(request, *args, **kwargs)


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
            'category', 'branch', 'created_by', 'parent'
        ).prefetch_related(
            'sub_accounts'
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
        
        # Filter by parent (top-level accounts only)
        show_parent_only = self.request.query_params.get('parent_only')
        if show_parent_only == 'true':
            queryset = queryset.filter(parent__isnull=True)
        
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
    
    @action(detail=False, methods=['get'])
    def parent_accounts(self, request):
        """Get all accounts that can be parents (filtered by account type if provided)."""
        account_type = request.query_params.get('account_type')
        
        queryset = Account.objects.filter(
            branch=request.active_branch,
            is_active=True
        ).select_related('parent').order_by('code')
        
        if account_type:
            queryset = queryset.filter(account_type=account_type)
        
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def sub_accounts(self, request, pk=None):
        """Get all sub-accounts of a specific account."""
        account = self.get_object()
        sub_accounts = account.sub_accounts.all().select_related('parent', 'category', 'created_by')
        serializer = self.get_serializer(sub_accounts, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def transactions(self, request, pk=None):
        """Get transactions for a specific account (placeholder for future implementation)."""
        account = self.get_object()
        # TODO: Implement transactions retrieval when transaction model is ready
        return Response({
            'account': self.get_serializer(account).data,
            'transactions': [],
            'message': 'Transaction feature coming soon'
        })
    
    @action(detail=True, methods=['get'])
    def statement(self, request, pk=None):
        """Get statement for a specific account (placeholder for future implementation)."""
        account = self.get_object()
        # TODO: Implement statement generation when transaction model is ready
        return Response({
            'account': self.get_serializer(account).data,
            'statement': {
                'opening_balance': account.balance,
                'closing_balance': account.balance,
                'transactions': []
            },
            'message': 'Statement feature coming soon'
        })
    
    def destroy(self, request, *args, **kwargs):
        """Prevent deletion of system accounts and accounts with sub-accounts."""
        instance = self.get_object()
        
        if instance.is_system:
            return Response(
                {'error': 'Cannot delete system accounts.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if instance.sub_accounts.exists():
            return Response(
                {'error': f'Cannot delete account with {instance.get_children_count()} sub-accounts. Delete or move sub-accounts first.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        return super().destroy(request, *args, **kwargs)


class BranchFinanceSettingsViewSet(viewsets.ModelViewSet):
    """ViewSet for Branch Finance Settings."""
    
    serializer_class = BranchFinanceSettingsSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'post', 'put', 'patch']
    
    def get_queryset(self):
        """Get settings for current branch."""
        if hasattr(self.request, 'active_branch'):
            return BranchFinanceSettings.objects.filter(
                branch=self.request.active_branch
            ).select_related('currency', 'branch', 'default_receivable_account', 'default_cash_account')
        return BranchFinanceSettings.objects.none()
    
    def list(self, request, *args, **kwargs):
        """Override list to return current branch settings instead of a list."""
        try:
            settings = BranchFinanceSettings.objects.get(
                branch=request.active_branch
            )
            serializer = self.get_serializer(settings)
            return Response(serializer.data)
        except BranchFinanceSettings.DoesNotExist:
            return Response(
                {'error': 'Finance settings not configured for this branch.'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    def create(self, request, *args, **kwargs):
        """Create finance settings for current branch."""
        logger.info(f"=== CREATE FINANCE SETTINGS ===")
        logger.info(f"User: {request.user.email}")
        logger.info(f"Has active_branch: {hasattr(request, 'active_branch')}")
        logger.info(f"Request data: {request.data}")
        
        if hasattr(request, 'active_branch'):
            logger.info(f"Active branch: {request.active_branch.name} (ID: {request.active_branch.id})")
        else:
            logger.error("NO ACTIVE BRANCH!")
            return Response(
                {'error': 'No branch context available'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check if settings already exist
        existing = BranchFinanceSettings.objects.filter(branch=request.active_branch).exists()
        logger.info(f"Settings already exist: {existing}")
        
        if existing:
            return Response(
                {'error': 'Finance settings already exist for this branch'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            serializer = self.get_serializer(data=request.data)
            logger.info(f"Serializer created")
            
            if not serializer.is_valid():
                logger.error(f"Serializer validation errors: {serializer.errors}")
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
            logger.info(f"Serializer is valid, saving...")
            instance = serializer.save(branch=request.active_branch)
            logger.info(f"Finance settings created successfully: {instance.id}")
            
            return Response(serializer.data, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            logger.error(f"Error creating finance settings: {str(e)}")
            logger.exception(e)
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
        

class OptionalFeeItemViewSet(viewsets.ModelViewSet):
    """ViewSet for OptionalFeeItem operations."""
    
    serializer_class = OptionalFeeItemSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get optional fee items for current branch."""
        if not hasattr(self.request, 'active_branch'):
            return OptionalFeeItem.objects.none()
        
        queryset = OptionalFeeItem.objects.filter(
            branch=self.request.active_branch
        ).order_by('name')
        
        # Filter by status
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        # Search
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) |
                Q(description__icontains=search)
            )
        
        return queryset
    
    def perform_create(self, serializer):
        """Set branch and creator when creating."""
        serializer.save(
            branch=self.request.active_branch,
            created_by=self.request.user
        )


class FeeStructureViewSet(viewsets.ModelViewSet):
    """ViewSet for FeeStructure operations."""
    
    serializer_class = FeeStructureSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get fee structures for current branch."""
        if not hasattr(self.request, 'active_branch'):
            return FeeStructure.objects.none()
        
        queryset = FeeStructure.objects.filter(
            branch=self.request.active_branch
        ).select_related(
            'academic_year', 'curriculum', 'branch', 'created_by'
        ).prefetch_related(
            'classes', 'sessions', 'sessions__fee_items', 'structure_optional_items'
        ).order_by('-academic_year__start_date', 'name')
        
        # Filter by academic year
        academic_year_id = self.request.query_params.get('academic_year')
        if academic_year_id:
            queryset = queryset.filter(academic_year_id=academic_year_id)
        
        # Filter by curriculum
        curriculum_id = self.request.query_params.get('curriculum')
        if curriculum_id:
            queryset = queryset.filter(curriculum_id=curriculum_id)
        
        # Filter by status
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        # Search
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) |
                Q(curriculum__name__icontains=search) |
                Q(academic_year__name__icontains=search)
            )
        
        return queryset
    
    def perform_create(self, serializer):
        """Set branch, creator, and auto-assign academic year."""
        
        # Get current academic year from finance settings
        try:
            finance_settings = BranchFinanceSettings.objects.get(
                branch=self.request.active_branch
            )
            
            academic_year = None
            if finance_settings.current_academic_year:
                academic_year = finance_settings.current_academic_year
            else:
                # Fallback: Get current academic year
                from apps.academics.models import AcademicYear
                academic_year = AcademicYear.objects.filter(
                    branch=self.request.active_branch,
                    is_current=True
                ).first()
                
                # If no current, get the latest
                if not academic_year:
                    academic_year = AcademicYear.objects.filter(
                        branch=self.request.active_branch,
                        is_active=True
                    ).order_by('-start_date').first()
            
            if not academic_year:
                raise ValidationError('Please create an academic year first or set one in Finance Settings.')
            
            serializer.save(
                branch=self.request.active_branch,
                created_by=self.request.user,
                academic_year=academic_year
            )
        except BranchFinanceSettings.DoesNotExist:
            # No finance settings yet, try to get current academic year
            from apps.academics.models import AcademicYear
            academic_year = AcademicYear.objects.filter(
                branch=self.request.active_branch,
                is_current=True
            ).first()
            
            if not academic_year:
                academic_year = AcademicYear.objects.filter(
                    branch=self.request.active_branch,
                    is_active=True
                ).order_by('-start_date').first()
            
            if not academic_year:
                raise ValidationError('Please create an academic year first in School Settings.')
            
            serializer.save(
                branch=self.request.active_branch,
                created_by=self.request.user,
                academic_year=academic_year
            )
    
    @action(detail=True, methods=['post'])
    def copy_from_structure(self, request, pk=None):
        """Copy fee items from another fee structure session."""
        target_structure = self.get_object()
        source_session_id = request.data.get('source_session_id')
        target_session_id = request.data.get('target_session_id')
        
        if not source_session_id or not target_session_id:
            return Response(
                {'error': 'Both source_session_id and target_session_id are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from .models import AcademicSession, FeeItem
            
            source_session = AcademicSession.objects.get(id=source_session_id)
            target_session = AcademicSession.objects.get(
                id=target_session_id,
                fee_structure=target_structure
            )
            
            # Copy fee items
            source_fee_items = source_session.fee_items.all()
            copied_count = 0
            
            for item in source_fee_items:
                # Check if item already exists
                if not target_session.fee_items.filter(name=item.name).exists():
                    FeeItem.objects.create(
                        session=target_session,
                        name=item.name,
                        description=item.description,
                        amount=item.amount,
                        is_optional=item.is_optional,
                        order=item.order,
                        optional_fee_item=item.optional_fee_item,
                        income_account=item.income_account
                    )
                    copied_count += 1
            
            return Response({
                'message': f'Successfully copied {copied_count} fee items.',
                'copied_count': copied_count
            })
        
        except AcademicSession.DoesNotExist:
            return Response(
                {'error': 'Source or target session not found.'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=True, methods=['get'])
    def statistics(self, request, pk=None):
        """Get statistics for a fee structure."""
        fee_structure = self.get_object()
        
        stats = {
            'total_classes': fee_structure.get_classes_count(),
            'total_students': fee_structure.get_students_count(),
            'total_mandatory_fees': str(fee_structure.get_total_mandatory_fees()),
            'sessions_count': fee_structure.sessions.count(),
            'total_fee_items': sum(
                session.fee_items.count() 
                for session in fee_structure.sessions.all()
            ),
        }
        
        return Response(stats)


class AcademicSessionViewSet(viewsets.ModelViewSet):
    """ViewSet for AcademicSession operations."""
    
    serializer_class = AcademicSessionSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get academic sessions."""
        if not hasattr(self.request, 'active_branch'):
            return AcademicSession.objects.none()
        
        queryset = AcademicSession.objects.filter(
            fee_structure__branch=self.request.active_branch
        ).select_related(
            'fee_structure'
        ).prefetch_related(
            'fee_items'
        ).order_by('fee_structure', 'order')
        
        # Filter by fee structure
        fee_structure_id = self.request.query_params.get('fee_structure')
        if fee_structure_id:
            queryset = queryset.filter(fee_structure_id=fee_structure_id)
        
        # Filter by status
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        return queryset
    
    @action(detail=True, methods=['get'])
    def fee_items(self, request, pk=None):
        """Get fee items for a session with detailed info."""
        session = self.get_object()
        fee_items = session.fee_items.all().order_by('order', 'name')
        
        return Response({
            'session': AcademicSessionSerializer(session).data,
            'fee_items': FeeItemSerializer(fee_items, many=True).data,
            'mandatory_total': str(session.get_mandatory_total())
        })


class FeeItemViewSet(viewsets.ModelViewSet):
    """ViewSet for FeeItem operations."""
    
    serializer_class = FeeItemSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get fee items."""
        if not hasattr(self.request, 'active_branch'):
            return FeeItem.objects.none()
        
        queryset = FeeItem.objects.filter(
            session__fee_structure__branch=self.request.active_branch
        ).select_related(
            'session', 'optional_fee_item', 'income_account'
        ).order_by('session', 'order', 'name')
        
        # Filter by session
        session_id = self.request.query_params.get('session')
        if session_id:
            queryset = queryset.filter(session_id=session_id)
        
        # Filter by optional status
        is_optional = self.request.query_params.get('is_optional')
        if is_optional is not None:
            queryset = queryset.filter(is_optional=is_optional.lower() == 'true')
        
        return queryset
    
    @action(detail=False, methods=['post'])
    def bulk_create(self, request):
        """Create multiple fee items at once."""
        session_id = request.data.get('session_id')
        fee_items = request.data.get('fee_items', [])
        
        if not session_id or not fee_items:
            return Response(
                {'error': 'session_id and fee_items are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from .models import AcademicSession, FeeItem
            
            session = AcademicSession.objects.get(
                id=session_id,
                fee_structure__branch=request.active_branch
            )
            
            created_items = []
            for item_data in fee_items:
                fee_item = FeeItem.objects.create(
                    session=session,
                    name=item_data['name'],
                    description=item_data.get('description', ''),
                    amount=item_data['amount'],
                    is_optional=item_data.get('is_optional', False),
                    order=item_data.get('order', 1),
                    optional_fee_item_id=item_data.get('optional_fee_item'),
                    income_account_id=item_data.get('income_account')
                )
                created_items.append(fee_item)
            
            return Response({
                'message': f'Successfully created {len(created_items)} fee items.',
                'fee_items': FeeItemSerializer(created_items, many=True).data
            }, status=status.HTTP_201_CREATED)
        
        except AcademicSession.DoesNotExist:
            return Response(
                {'error': 'Session not found.'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )


class FeeStructureOptionalItemViewSet(viewsets.ModelViewSet):
    """ViewSet for FeeStructureOptionalItem operations."""
    
    serializer_class = FeeStructureOptionalItemSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get structure optional items."""
        if not hasattr(self.request, 'active_branch'):
            return FeeStructureOptionalItem.objects.none()
        
        queryset = FeeStructureOptionalItem.objects.filter(
            fee_structure__branch=self.request.active_branch
        ).select_related(
            'fee_structure', 'optional_fee_item', 'session'
        ).order_by('fee_structure', 'session')
        
        # Filter by fee structure
        fee_structure_id = self.request.query_params.get('fee_structure')
        if fee_structure_id:
            queryset = queryset.filter(fee_structure_id=fee_structure_id)
        
        return queryset


class StudentOptionalFeeViewSet(viewsets.ModelViewSet):
    """ViewSet for StudentOptionalFee operations."""
    
    serializer_class = StudentOptionalFeeSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get student optional fees."""
        if not hasattr(self.request, 'active_branch'):
            return StudentOptionalFee.objects.none()
        
        queryset = StudentOptionalFee.objects.filter(
            student__branch=self.request.active_branch
        ).select_related(
            'student', 'optional_fee_item', 'academic_year', 'session', 'assigned_by'
        ).order_by('-assigned_at')
        
        # Filter by student
        student_id = self.request.query_params.get('student')
        if student_id:
            queryset = queryset.filter(student_id=student_id)
        
        # Filter by academic year
        academic_year_id = self.request.query_params.get('academic_year')
        if academic_year_id:
            queryset = queryset.filter(academic_year_id=academic_year_id)
        
        # Filter by status
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        return queryset
    
    def perform_create(self, serializer):
        """Set assigner when creating."""
        serializer.save(assigned_by=self.request.user)
    
    @action(detail=False, methods=['post'])
    def bulk_assign(self, request):
        """Assign optional fees to multiple students."""
        student_ids = request.data.get('student_ids', [])
        optional_fee_item_id = request.data.get('optional_fee_item_id')
        amount = request.data.get('amount')
        academic_year_id = request.data.get('academic_year_id')
        session_id = request.data.get('session_id')
        
        if not student_ids or not optional_fee_item_id or not amount or not academic_year_id:
            return Response(
                {'error': 'student_ids, optional_fee_item_id, amount, and academic_year_id are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from .models import StudentOptionalFee
            from apps.students.models import Student
            
            students = Student.objects.filter(
                id__in=student_ids,
                branch=request.active_branch
            )
            
            created_count = 0
            for student in students:
                # Check if already exists
                exists = StudentOptionalFee.objects.filter(
                    student=student,
                    optional_fee_item_id=optional_fee_item_id,
                    academic_year_id=academic_year_id,
                    session_id=session_id
                ).exists()
                
                if not exists:
                    StudentOptionalFee.objects.create(
                        student=student,
                        optional_fee_item_id=optional_fee_item_id,
                        amount=amount,
                        academic_year_id=academic_year_id,
                        session_id=session_id,
                        assigned_by=request.user
                    )
                    created_count += 1
            
            return Response({
                'message': f'Successfully assigned optional fee to {created_count} students.',
                'assigned_count': created_count
            })
        
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
