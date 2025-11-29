from django.forms import ValidationError
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q, Count, Sum, Prefetch
from django.db import transaction
from django.core.cache import cache
from django_ratelimit.decorators import ratelimit
from django.utils.decorators import method_decorator
from datetime import datetime, timedelta

from .models import (
    AcademicSession,
    Currency,
    FeeItem,
    FeeStructure,
    FeeStructureOptionalItem,
    OptionalFeeItem,
    AccountCategory,
    Account,
    BranchFinanceSettings,
    AccountType,
    StudentOptionalFee,
    PaymentMethod, Tax, Invoice, InvoiceItem, 
    Receipt, ReceiptItem, Account
    
)
from .serializers import (
    AcademicSessionSerializer,
    CurrencySerializer,
    FeeItemSerializer,
    FeeStructureOptionalItemSerializer,
    FeeStructureSerializer,
    OptionalFeeItemSerializer,
    AccountCategorySerializer,
    AccountSerializer,
    BranchFinanceSettingsSerializer,
    AccountTypeSerializer,
    StudentOptionalFeeSerializer,
    TaxSerializer,
    PaymentMethodSerializer, TaxSerializer,
    InvoiceSerializer, InvoiceCreateSerializer,
    ReceiptSerializer, ReceiptCreateSerializer
    
)

from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
def send_finance_notification(branch_id, event_type, data):
    """Send real-time notification to WebSocket clients"""
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        f'finance_branch_{branch_id}',
        {
            'type': event_type,
            'data': data
        }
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


# ===== PAYMENT METHOD VIEWS =====

@method_decorator(ratelimit(key='user', rate='100/h', method='POST'), name='create')
@method_decorator(ratelimit(key='user', rate='100/h', method='PUT'), name='update')
@method_decorator(ratelimit(key='user', rate='100/h', method='PATCH'), name='partial_update')
class PaymentMethodViewSet(viewsets.ModelViewSet):
    """ViewSet for Payment Methods with caching"""
    
    serializer_class = PaymentMethodSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get payment methods for active branch with caching"""
        branch = self.request.active_branch
        cache_key = f'payment_methods_branch_{branch.id}'
        
        # Try cache first
        cached_data = cache.get(cache_key)
        if cached_data is not None:
            return cached_data
        
        # Query database
        queryset = PaymentMethod.objects.filter(
            branch=branch
        ).select_related('account', 'branch', 'created_by')
        
        # Filter by active status if requested
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        # Cache for 1 hour
        cache.set(cache_key, queryset, 3600)
        
        return queryset
    
    def perform_create(self, serializer):
        """Create payment method and clear cache"""
        serializer.save(
            branch=self.request.active_branch,
            created_by=self.request.user
        )
    
    def perform_update(self, serializer):
        """Update payment method and clear cache"""
        serializer.save()
    
    def perform_destroy(self, instance):
        """Delete payment method and clear cache"""
        instance.delete()


# ===== TAX VIEWS =====

@method_decorator(ratelimit(key='user', rate='100/h', method='POST'), name='create')
@method_decorator(ratelimit(key='user', rate='100/h', method='PUT'), name='update')
class TaxViewSet(viewsets.ModelViewSet):
    """ViewSet for Taxes with caching"""
    
    serializer_class = TaxSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get taxes for active branch with caching"""
        branch = self.request.active_branch
        cache_key = f'taxes_branch_{branch.id}'
        
        # Try cache first
        cached_data = cache.get(cache_key)
        if cached_data is not None:
            return cached_data
        
        # Query database
        queryset = Tax.objects.filter(
            branch=branch
        ).select_related('account', 'branch', 'created_by')
        
        # Filter by tax type if requested
        tax_type = self.request.query_params.get('tax_type')
        if tax_type:
            queryset = queryset.filter(tax_type=tax_type)
        
        # Filter by active status
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        # Cache for 1 hour
        cache.set(cache_key, queryset, 3600)
        
        return queryset
    
    def perform_create(self, serializer):
        """Create tax and clear cache"""
        serializer.save(
            branch=self.request.active_branch,
            created_by=self.request.user
        )
    
    def perform_update(self, serializer):
        """Update tax and clear cache"""
        serializer.save()
    
    def perform_destroy(self, instance):
        """Delete tax and clear cache"""
        instance.delete()


# ===== INVOICE VIEWS =====

@method_decorator(ratelimit(key='user', rate='200/h', method='POST'), name='create')
@method_decorator(ratelimit(key='user', rate='500/h', method='GET'), name='list')
class InvoiceViewSet(viewsets.ModelViewSet):
    """ViewSet for Invoices with advanced filtering and caching"""
    
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        """Return appropriate serializer based on action"""
        if self.action == 'create':
            return InvoiceCreateSerializer
        return InvoiceSerializer
    
    def get_queryset(self):
        """Get invoices with optimized queries and filtering"""
        branch = self.request.active_branch
        
        queryset = Invoice.objects.filter(
            branch=branch
        ).select_related(
            'student', 'classroom', 'academic_session', 
            'fee_structure', 'branch', 'created_by'
        ).prefetch_related(
            Prefetch('items', queryset=InvoiceItem.objects.select_related('fee_item', 'tax'))
        )
        
        # Filter by student
        student_id = self.request.query_params.get('student')
        if student_id:
            queryset = queryset.filter(student_id=student_id)
        
        # Filter by classroom
        classroom_id = self.request.query_params.get('classroom')
        if classroom_id:
            queryset = queryset.filter(classroom_id=classroom_id)
        
        # Filter by academic session
        session_id = self.request.query_params.get('academic_session')
        if session_id:
            queryset = queryset.filter(academic_session_id=session_id)
        
        # Filter by status
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        # Filter by date range
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if start_date:
            queryset = queryset.filter(invoice_date__gte=start_date)
        if end_date:
            queryset = queryset.filter(invoice_date__lte=end_date)
        
        # Search by reference or student name
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(reference__icontains=search) |
                Q(student__first_name__icontains=search) |
                Q(student__last_name__icontains=search) |
                Q(student__admission_number__icontains=search)
            )
        
        # Order by most recent first
        queryset = queryset.order_by('-invoice_date', '-created_at')
        
        return queryset
    def create(self, request, *args, **kwargs):
        """Create invoice and return proper response"""
        # Use InvoiceCreateSerializer for input validation
        serializer = InvoiceCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        
				# Create the invoice
        invoice = serializer.save()
        
        # Send WebSocket notification
        send_finance_notification(
            branch_id=invoice.branch_id,
            event_type='invoice_created',
            data={
                'invoice_id': invoice.id,
                'reference': invoice.reference,
                'student_name': f"{invoice.student.first_name} {invoice.student.last_name}",
                'total': str(invoice.total),
                'status': invoice.status,
            }
        )
        
        # ✅ Use InvoiceSerializer for response
        response_serializer = InvoiceSerializer(invoice, context={'request': request})
        
        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED
        )
    
    # def perform_create(self, serializer):
    #     """Create invoice and send real-time notification"""
    #     # Save the invoice to get the created instance
    #     invoice = serializer.save() 
        
    #     # Send WebSocket notification
    #     send_finance_notification(
    #         branch_id=invoice.branch_id,
    #         event_type='invoice_created',
    #         data={
    #             'invoice_id': invoice.id,
    #             'reference': invoice.reference,
    #             # Ensure .student is available (it should be if you used select_related/prefetch in get_queryset)
    #             # In perform_create, the serializer *should* populate student, but access it safely.
    #             # Assuming student is available on the invoice object
    #             'student_name': f"{invoice.student.first_name} {invoice.student.last_name}",
    #             'total': str(invoice.total), # Convert Decimal to string for JSON safety
    #             'status': invoice.status,
    #         }
    #     )
    
    @action(detail=True, methods=['post'])
    @ratelimit(key='user', rate='50/h', method='POST')
    def record_payment(self, request, pk=None):
        """Record a payment against this invoice"""
        invoice = self.get_object()
        
        amount = request.data.get('amount')
        payment_method_id = request.data.get('payment_method')
        payment_reference = request.data.get('payment_reference', '')
        notes = request.data.get('notes', '')
        
        if not amount or not payment_method_id:
            return Response(
                {'error': 'Amount and payment method are required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            payment_method = PaymentMethod.objects.get(
                id=payment_method_id,
                branch=request.active_branch
            )
            
            with transaction.atomic():
                receipt = invoice.record_payment(
                    amount=amount,
                    payment_method=payment_method,
                    payment_reference=payment_reference,
                    notes=notes
                )
                # --- START: Send WebSocket notification after successful transaction ---
            send_finance_notification(
                branch_id=invoice.branch_id,
                event_type='payment_received',
                data={
                    'invoice_id': invoice.id,
                    'reference': invoice.reference,
                    'amount_paid': str(amount),
                    'receipt_reference': receipt.reference,
                    'new_status': invoice.status,
                }
            )
            # --- END: Send WebSocket notification ---
            
            return Response({
                'success': True,
                'message': 'Payment recorded successfully',
                'receipt': ReceiptSerializer(receipt).data,
                'invoice': InvoiceSerializer(invoice).data
            })
        
        except PaymentMethod.DoesNotExist:
            return Response(
                {'error': 'Payment method not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            logger.error(f"Error recording payment: {str(e)}")
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=False, methods=['post'])
    @ratelimit(key='user', rate='10/h', method='POST')
    def bulk_generate(self, request):
        """Generate invoices for multiple students"""
        classroom_id = request.data.get('classroom')
        academic_session_id = request.data.get('academic_session')
        fee_structure_id = request.data.get('fee_structure')
        invoice_date = request.data.get('invoice_date')
        due_date = request.data.get('due_date')
        
        if not all([classroom_id, academic_session_id, fee_structure_id]):
            return Response(
                {'error': 'Classroom, academic session, and fee structure are required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from apps.academics.models import Class
            from apps.students.models import Student
            
            classroom = Class.objects.get(id=classroom_id, branch=request.active_branch)
            students = Student.objects.filter(classroom=classroom, is_active=True)
            
            if students.count() == 0:
                return Response(
                    {'error': 'No active students found in this classroom'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Get fee items from the session
            from .models import FeeStructure, AcademicSession
            
            fee_structure = FeeStructure.objects.get(id=fee_structure_id, branch=request.active_branch)
            academic_session = AcademicSession.objects.get(id=academic_session_id, fee_structure=fee_structure)
            
            # Get all fee items for this session
            fee_items = academic_session.fee_items.filter(is_active=True)
            
            if fee_items.count() == 0:
                return Response(
                    {'error': 'No fee items found for this session'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Generate invoices
            created_invoices = []
            
            with transaction.atomic():
                for student in students:
                    # Create invoice
                    invoice = Invoice.objects.create(
                        student=student,
                        classroom=classroom,
                        academic_session=academic_session,
                        fee_structure=fee_structure,
                        invoice_date=invoice_date or datetime.now().date(),
                        due_date=due_date,
                        branch=request.active_branch,
                        created_by=request.user
                    )
                    
                    # Add fee items
                    for fee_item in fee_items:
                        InvoiceItem.objects.create(
                            invoice=invoice,
                            fee_item=fee_item,
                            name=fee_item.name,
                            description=fee_item.description,
                            rate=fee_item.amount,
                            quantity=1,
                            order=fee_item.order
                        )
                    
                    created_invoices.append(invoice)
            
            return Response({
                'success': True,
                'message': f'Generated {len(created_invoices)} invoices successfully',
                'count': len(created_invoices),
                'invoices': InvoiceSerializer(created_invoices, many=True).data
            })
        
        except Exception as e:
            logger.error(f"Error generating bulk invoices: {str(e)}")
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get invoice summary statistics"""
        branch = request.active_branch
        cache_key = f'invoice_summary_branch_{branch.id}'
        
        # Try cache first (cache for 5 minutes)
        cached_data = cache.get(cache_key)
        if cached_data:
            return Response(cached_data)
        
        queryset = self.get_queryset()
        
        summary = {
            'total_invoices': queryset.count(),
            'unpaid': queryset.filter(status='unpaid').count(),
            'uncleared': queryset.filter(status='uncleared').count(),
            'paid': queryset.filter(status='paid').count(),
            'total_amount': queryset.aggregate(Sum('total'))['total__sum'] or 0,
            'total_paid': queryset.aggregate(Sum('amount_paid'))['amount_paid__sum'] or 0,
            'total_balance': queryset.aggregate(Sum('balance'))['balance__sum'] or 0,
        }
        
        # Cache for 5 minutes
        cache.set(cache_key, summary, 300)
        
        return Response(summary)
    
    @action(detail=False, methods=['get'])
    def student_pending(self, request):
        """Get pending invoices for a specific student with credit info"""
        student_id = request.query_params.get('student')
        
        if not student_id:
            return Response(
                {'error': 'Student ID is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from apps.students.models import Student
            
            student = Student.objects.get(id=student_id, branch=request.active_branch)
            
            # Get invoices with balance > 0
            invoices = Invoice.objects.filter(
                student_id=student_id,
                branch=request.active_branch,
                balance__gt=0
            ).select_related(
                'student', 'classroom', 'academic_session', 'fee_structure'
            ).order_by('invoice_date')
            
            serializer = InvoiceSerializer(invoices, many=True)
            
            available_credit = student.get_available_credit()
            
            return Response({
                'invoices': serializer.data,
                'count': invoices.count(),
                'available_credit': str(available_credit),  
                'has_credit': available_credit > 0
            })
        
        except Student.DoesNotExist:
            return Response(
                {'error': 'Student not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            logger.error(f"Error fetching student invoices: {str(e)}")
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )


# ===== RECEIPT VIEWS =====

@method_decorator(ratelimit(key='user', rate='200/h', method='POST'), name='create')
@method_decorator(ratelimit(key='user', rate='500/h', method='GET'), name='list')
class ReceiptViewSet(viewsets.ModelViewSet):
    """ViewSet for Receipts with filtering and caching"""
    
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        """Return appropriate serializer based on action"""
        if self.action == 'create':
            return ReceiptCreateSerializer
        return ReceiptSerializer
    
    def get_queryset(self):
        """Get receipts with optimized queries and filtering"""
        branch = self.request.active_branch
        
        queryset = Receipt.objects.filter(
            branch=branch
        ).select_related(
            'student', 'payment_method', 'branch', 'created_by'
        ).prefetch_related(
            Prefetch('items', queryset=ReceiptItem.objects.select_related('invoice'))
        )
        
        # Filter by student
        student_id = self.request.query_params.get('student')
        if student_id:
            queryset = queryset.filter(student_id=student_id)
        
        # Filter by status
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        # Filter by date range
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if start_date:
            queryset = queryset.filter(payment_date__gte=start_date)
        if end_date:
            queryset = queryset.filter(payment_date__lte=end_date)
        
        # Search by reference or student name
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(reference__icontains=search) |
                Q(student__first_name__icontains=search) |
                Q(student__last_name__icontains=search) |
                Q(payment_reference__icontains=search)
            )
        
        # Order by most recent first
        queryset = queryset.order_by('-payment_date', '-created_at')
        
        return queryset
    
    # def perform_create(self, serializer):
    #     """Create receipt and send real-time notification"""
    #     # Save the receipt to get the created instance
    #     receipt = serializer.save()
        
    #     # Send WebSocket notification
    #     send_finance_notification(
    #         branch_id=receipt.branch_id,
    #         event_type='receipt_generated',
    #         data={
    #             'receipt_id': receipt.id,
    #             'reference': receipt.reference,
    #             # Assuming .student is available on the receipt object
    #             'student_name': f"{receipt.student.first_name} {receipt.student.last_name}",
    #             'amount_received': str(receipt.amount_received), # Convert Decimal to string for JSON safety
    #             'status': receipt.status,
    #         }
    #     )
    def create(self, request, *args, **kwargs):
        """Create receipt and return proper response"""
        # Use ReceiptCreateSerializer for input validation
        serializer = ReceiptCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        
        # Create the receipt
        receipt = serializer.save()
        
        # Send WebSocket notification if needed
        send_finance_notification(
            branch_id=receipt.branch_id,
            event_type='receipt_created',
            data={
                'receipt_id': receipt.id,
                'reference': receipt.reference,
                'student_name': f"{receipt.student.first_name} {receipt.student.last_name}",
                'amount_received': str(receipt.amount_received),
                'status': receipt.status,
            }
        )
        
        # ✅ Use ReceiptSerializer for response
        response_serializer = ReceiptSerializer(receipt, context={'request': request})
        
        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED
        )
    
    @action(detail=True, methods=['post'])
    @ratelimit(key='user', rate='50/h', method='POST')
    def assign_credit(self, request, pk=None):
        """Assign overpayment/credit to an invoice"""
        receipt = self.get_object()
        
        invoice_id = request.data.get('invoice_id')
        amount = request.data.get('amount')
        
        if not invoice_id or not amount:
            return Response(
                {'error': 'Invoice ID and amount are required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            invoice = Invoice.objects.get(
                id=invoice_id,
                student=receipt.student,
                branch=request.active_branch
            )
            
            with transaction.atomic():
                receipt.assign_to_invoice(invoice, float(amount))
            
            return Response({
                'success': True,
                'message': 'Credit assigned successfully',
                'receipt': ReceiptSerializer(receipt).data,
                'invoice': InvoiceSerializer(invoice).data
            })
        
        except Invoice.DoesNotExist:
            return Response(
                {'error': 'Invoice not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            logger.error(f"Error assigning credit: {str(e)}")
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get receipt summary statistics"""
        branch = request.active_branch
        cache_key = f'receipt_summary_branch_{branch.id}'
        
        # Try cache first (cache for 5 minutes)
        cached_data = cache.get(cache_key)
        if cached_data:
            return Response(cached_data)
        
        queryset = self.get_queryset()
        
        summary = {
            'total_receipts': queryset.count(),
            'pending': queryset.filter(status='pending').count(),
            'complete': queryset.filter(status='complete').count(),
            'total_received': queryset.aggregate(Sum('amount_received'))['amount_received__sum'] or 0,
            'total_cleared': queryset.aggregate(Sum('amount_cleared'))['amount_cleared__sum'] or 0,
            'total_overpayment': queryset.aggregate(Sum('overpayment'))['overpayment__sum'] or 0,
        }

        # Cache for 5 minutes
        cache.set(cache_key, summary, 300)

        return Response(summary)


from rest_framework.views import APIView
from apps.academics.models import Term
from django.db import models as django_models


class GenerateInvoicesView(APIView):
    """
    API view to generate invoices for students based on fee structure and term.
    Supports both classroom-based and individual student invoicing.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Generate invoices for students."""
        from apps.academics.models import Class, Term
        from apps.students.models import Student

        # Extract request data
        fee_structure_id = request.data.get('fee_structure_id')
        term_id = request.data.get('term_id')
        invoice_type = request.data.get('invoice_type', 'classroom')  # 'classroom' or 'student'
        mode_of_learning = request.data.get('mode_of_learning')  # 'day', 'boarding', or None for all
        classroom_id = request.data.get('classroom_id')
        student_ids = request.data.get('student_ids', [])
        fee_item_ids = request.data.get('fee_item_ids', [])
        narration = request.data.get('narration', '')
        invoice_date = request.data.get('invoice_date')
        due_date = request.data.get('due_date')
        update_existing = request.data.get('update_existing', False)
        show_arrears = request.data.get('show_arrears', False)

        # Validate required fields
        if not fee_structure_id or not term_id:
            return Response({
                'error': 'Fee structure and term are required'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not fee_item_ids:
            return Response({
                'error': 'At least one fee item must be selected'
            }, status=status.HTTP_400_BAD_REQUEST)

        if invoice_type == 'classroom' and not classroom_id:
            return Response({
                'error': 'Classroom is required for classroom invoicing'
            }, status=status.HTTP_400_BAD_REQUEST)

        if invoice_type == 'student' and not student_ids:
            return Response({
                'error': 'At least one student must be selected'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get fee structure
            fee_structure = FeeStructure.objects.get(
                id=fee_structure_id,
                branch=request.active_branch
            )
        except FeeStructure.DoesNotExist:
            return Response({
                'error': 'Fee structure not found'
            }, status=status.HTTP_404_NOT_FOUND)

        try:
            # Get term
            term = Term.objects.get(id=term_id)
        except Term.DoesNotExist:
            return Response({
                'error': 'Term not found'
            }, status=status.HTTP_404_NOT_FOUND)

        # Get or create academic session for this term
        session, _ = AcademicSession.objects.get_or_create(
            fee_structure=fee_structure,
            name=term.name,
            defaults={
                'start_date': term.start_date,
                'end_date': term.end_date,
                'order': term.term_number,
                'is_active': True
            }
        )

        # Get selected fee items
        selected_fee_items = FeeItem.objects.filter(
            id__in=fee_item_ids,
            session=session
        )

        if not selected_fee_items.exists():
            return Response({
                'error': 'No valid fee items found'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Get students based on invoice type
        if invoice_type == 'classroom':
            try:
                classroom = Class.objects.get(
                    id=classroom_id,
                    branch=request.active_branch
                )
            except Class.DoesNotExist:
                return Response({
                    'error': 'Classroom not found'
                }, status=status.HTTP_404_NOT_FOUND)

            students = Student.objects.filter(
                classroom=classroom,
                is_active=True
            )

            # Filter by mode of learning if specified
            if mode_of_learning:
                students = students.filter(mode_of_study=mode_of_learning)
        else:
            # Individual students
            students = Student.objects.filter(
                id__in=student_ids,
                branch=request.active_branch,
                is_active=True
            )
            classroom = None

        if not students.exists():
            return Response({
                'error': 'No students found matching the criteria'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Parse dates
        from datetime import datetime as dt
        parsed_invoice_date = dt.strptime(invoice_date, '%Y-%m-%d').date() if invoice_date else dt.now().date()
        parsed_due_date = dt.strptime(due_date, '%Y-%m-%d').date() if due_date else None

        # Generate invoices
        created_invoices = []
        updated_invoices = []
        skipped_count = 0

        with transaction.atomic():
            for student in students:
                # Get student's classroom for individual student invoicing
                student_classroom = classroom or student.classroom

                # Check if invoice already exists for this student/session
                existing_invoice = Invoice.objects.filter(
                    student=student,
                    academic_session=session,
                    fee_structure=fee_structure,
                    branch=request.active_branch
                ).first()

                if existing_invoice:
                    if update_existing:
                        # Update existing invoice
                        existing_invoice.invoice_date = parsed_invoice_date
                        if parsed_due_date:
                            existing_invoice.due_date = parsed_due_date
                        if narration:
                            existing_invoice.notes = narration
                        existing_invoice.save()

                        # Remove existing items and add new ones
                        existing_invoice.items.all().delete()

                        # Add selected fee items
                        for fee_item in selected_fee_items:
                            InvoiceItem.objects.create(
                                invoice=existing_invoice,
                                fee_item=fee_item,
                                name=fee_item.name,
                                description=fee_item.description,
                                rate=fee_item.amount,
                                quantity=1,
                                order=fee_item.order
                            )

                        # Recalculate totals
                        existing_invoice.update_totals()
                        updated_invoices.append(existing_invoice)
                    else:
                        skipped_count += 1
                        continue
                else:
                    # Create new invoice
                    invoice = Invoice.objects.create(
                        student=student,
                        classroom=student_classroom,
                        academic_session=session,
                        fee_structure=fee_structure,
                        invoice_date=parsed_invoice_date,
                        due_date=parsed_due_date,
                        notes=narration,
                        branch=request.active_branch,
                        created_by=request.user
                    )

                    # Add selected fee items
                    for fee_item in selected_fee_items:
                        InvoiceItem.objects.create(
                            invoice=invoice,
                            fee_item=fee_item,
                            name=fee_item.name,
                            description=fee_item.description,
                            rate=fee_item.amount,
                            quantity=1,
                            order=fee_item.order
                        )

                    # Calculate totals
                    invoice.update_totals()
                    created_invoices.append(invoice)

        # Send WebSocket notification
        total_processed = len(created_invoices) + len(updated_invoices)
        if total_processed > 0:
            send_finance_notification(
                branch_id=request.active_branch.id,
                event_type='invoices_generated',
                data={
                    'created_count': len(created_invoices),
                    'updated_count': len(updated_invoices),
                    'skipped_count': skipped_count,
                    'fee_structure_name': fee_structure.name,
                    'term_name': term.name,
                }
            )

        return Response({
            'success': True,
            'message': f'Successfully generated invoices',
            'created_count': len(created_invoices),
            'updated_count': len(updated_invoices),
            'skipped_count': skipped_count,
            'total_students': students.count(),
        }, status=status.HTTP_201_CREATED)


class TermFeeItemsView(APIView):
    """
    API view to manage fee items for a specific term within a fee structure.
    This automatically creates an AcademicSession for the term if it doesn't exist.
    """
    permission_classes = [IsAuthenticated]

    def get_or_create_session(self, fee_structure, term):
        """Get or create an AcademicSession for the given term."""
        session, created = AcademicSession.objects.get_or_create(
            fee_structure=fee_structure,
            name=term.name,
            defaults={
                'start_date': term.start_date,
                'end_date': term.end_date,
                'order': term.term_number,
                'is_active': True
            }
        )
        return session

    def get(self, request, structure_id, term_id):
        """Get fee items for a term."""
        try:
            fee_structure = FeeStructure.objects.get(
                id=structure_id,
                branch=request.active_branch
            )
        except FeeStructure.DoesNotExist:
            return Response({
                'error': 'Fee structure not found'
            }, status=status.HTTP_404_NOT_FOUND)

        try:
            term = Term.objects.get(id=term_id)
        except Term.DoesNotExist:
            return Response({
                'error': 'Term not found'
            }, status=status.HTTP_404_NOT_FOUND)

        # Get or create session for this term
        session = self.get_or_create_session(fee_structure, term)

        # Get fee items for this session
        fee_items = FeeItem.objects.filter(session=session).order_by('order', 'name')

        return Response({
            'fee_items': FeeItemSerializer(fee_items, many=True).data,
            'session_id': session.id,
            'mandatory_total': str(session.get_mandatory_total())
        })

    def post(self, request, structure_id, term_id):
        """Add a fee item to the term."""
        try:
            fee_structure = FeeStructure.objects.get(
                id=structure_id,
                branch=request.active_branch
            )
        except FeeStructure.DoesNotExist:
            return Response({
                'error': 'Fee structure not found'
            }, status=status.HTTP_404_NOT_FOUND)

        try:
            term = Term.objects.get(id=term_id)
        except Term.DoesNotExist:
            return Response({
                'error': 'Term not found'
            }, status=status.HTTP_404_NOT_FOUND)

        # Get or create session for this term
        session = self.get_or_create_session(fee_structure, term)

        # Create the fee item
        name = request.data.get('name')
        amount = request.data.get('amount')
        description = request.data.get('description', '')
        is_optional = request.data.get('is_optional', False)
        income_account_id = request.data.get('income_account')

        if not name or amount is None:
            return Response({
                'error': 'Name and amount are required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get next order number
            max_order = FeeItem.objects.filter(session=session).aggregate(
                max_order=django_models.Max('order')
            )['max_order'] or 0

            fee_item = FeeItem.objects.create(
                session=session,
                name=name,
                description=description,
                amount=amount,
                is_optional=is_optional,
                order=max_order + 1,
                income_account_id=income_account_id if income_account_id else None
            )

            return Response({
                'success': True,
                'message': 'Fee item created successfully',
                'fee_item': FeeItemSerializer(fee_item).data
            }, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)


class TermFeeItemDetailView(APIView):
    """API view to manage individual fee items within a term."""
    permission_classes = [IsAuthenticated]

    def delete(self, request, structure_id, term_id, item_id):
        """Delete a fee item."""
        try:
            fee_structure = FeeStructure.objects.get(
                id=structure_id,
                branch=request.active_branch
            )
        except FeeStructure.DoesNotExist:
            return Response({
                'error': 'Fee structure not found'
            }, status=status.HTTP_404_NOT_FOUND)

        try:
            # Find the session for this term
            term = Term.objects.get(id=term_id)
            session = AcademicSession.objects.get(
                fee_structure=fee_structure,
                name=term.name
            )

            fee_item = FeeItem.objects.get(id=item_id, session=session)
            fee_item.delete()

            return Response({
                'success': True,
                'message': 'Fee item deleted successfully'
            })

        except (Term.DoesNotExist, AcademicSession.DoesNotExist, FeeItem.DoesNotExist):
            return Response({
                'error': 'Fee item not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def put(self, request, structure_id, term_id, item_id):
        """Update a fee item."""
        try:
            fee_structure = FeeStructure.objects.get(
                id=structure_id,
                branch=request.active_branch
            )
        except FeeStructure.DoesNotExist:
            return Response({
                'error': 'Fee structure not found'
            }, status=status.HTTP_404_NOT_FOUND)

        try:
            term = Term.objects.get(id=term_id)
            session = AcademicSession.objects.get(
                fee_structure=fee_structure,
                name=term.name
            )

            fee_item = FeeItem.objects.get(id=item_id, session=session)

            # Update fields
            if 'name' in request.data:
                fee_item.name = request.data['name']
            if 'amount' in request.data:
                fee_item.amount = request.data['amount']
            if 'description' in request.data:
                fee_item.description = request.data['description']
            if 'is_optional' in request.data:
                fee_item.is_optional = request.data['is_optional']
            if 'order' in request.data:
                fee_item.order = request.data['order']
            if 'income_account' in request.data:
                fee_item.income_account_id = request.data['income_account']

            fee_item.save()

            return Response({
                'success': True,
                'message': 'Fee item updated successfully',
                'fee_item': FeeItemSerializer(fee_item).data
            })

        except (Term.DoesNotExist, AcademicSession.DoesNotExist, FeeItem.DoesNotExist):
            return Response({
                'error': 'Fee item not found'
            }, status=status.HTTP_404_NOT_FOUND)