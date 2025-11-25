from rest_framework import serializers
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
    StudentOptionalFee,
    Tax,
    Invoice,
    InvoiceItem,
    Receipt,
    ReceiptItem
)
from django.db.models import Q
from django.db import transaction
from django.utils import timezone
from datetime import timedelta
from decimal import Decimal

from apps.students.models import Student
from apps.academics.models import Class


class CurrencySerializer(serializers.ModelSerializer):
    """Serializer for Currency model."""

    class Meta:
        model = Currency
        fields = ['id', 'code', 'name', 'symbol', 'is_active', 'created_at']
        read_only_fields = ['id', 'is_active', 'created_at']


class AccountCategorySerializer(serializers.ModelSerializer):
    """Serializer for Account Category model."""
    
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    accounts_count = serializers.IntegerField(source='accounts.count', read_only=True)
    
    class Meta:
        model = AccountCategory
        fields = [
            'id', 'name', 'description', 'branch', 'branch_name',
            'accounts_count', 'created_at'
        ]
        read_only_fields = ['id', 'branch', 'created_at']
        
class AccountTypeSerializer(serializers.ModelSerializer):
    """Serializer for AccountType model."""
    
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    accounts_count = serializers.IntegerField(source='accounts.count', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True, allow_null=True)
    
    class Meta:
        model = AccountType
        fields = [
            'id', 'category', 'category_display', 'code', 'name', 'description',
            'is_active', 'is_system', 'branch', 'branch_name', 'accounts_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'is_system', 'is_active', 'created_at', 'updated_at']
    
    def validate_code(self, value):
        """Validate code uniqueness within branch."""
        request = self.context.get('request')
        if request and hasattr(request, 'active_branch'):
            branch = request.active_branch
            
            if self.instance:
                if AccountType.objects.filter(code=value, branch=branch).exclude(pk=self.instance.pk).exists():
                    raise serializers.ValidationError(f"Account type with code '{value}' already exists.")
            else:
                if AccountType.objects.filter(code=value, branch=branch).exists():
                    raise serializers.ValidationError(f"Account type with code '{value}' already exists.")
        return value


class AccountSerializer(serializers.ModelSerializer):
    """Serializer for Account model with hierarchical support."""
    
    account_type_display = serializers.CharField(source='get_account_type_display', read_only=True)
    subtype_display = serializers.SerializerMethodField()
    account_subtype_name = serializers.CharField(source='account_subtype.name', read_only=True, allow_null=True)
    category_name = serializers.CharField(source='category.name', read_only=True, allow_null=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    parent_name = serializers.CharField(source='parent.name', read_only=True, allow_null=True)
    parent_code = serializers.CharField(source='parent.code', read_only=True, allow_null=True)
    full_path = serializers.CharField(source='get_full_path', read_only=True)
    children_count = serializers.IntegerField(source='get_children_count', read_only=True)
    
    # Available account types based on account type
    available_subtypes = serializers.SerializerMethodField()
    
    class Meta:
        model = Account
        fields = [
            'id', 'code', 'name', 'account_type', 'account_type_display',
            'account_subtype', 'account_subtype_name', 'subtype_display',
            'parent', 'parent_name', 'parent_code', 'full_path', 'children_count',
            'category', 'category_name', 'description', 'balance',
            'is_active', 'is_system', 'branch', 'branch_name', 'created_by', 'created_by_name',
            'created_at', 'updated_at', 'available_subtypes',
            # Keep old fields for backward compatibility
            'asset_subtype', 'liability_subtype', 'income_subtype', 'expense_subtype', 'equity_subtype'
        ]
        read_only_fields = ['id', 'branch', 'balance', 'is_system', 'is_active', 'created_by', 'created_at', 'updated_at']
    
    def get_subtype_display(self, obj):
        """Get display name for subtype."""
        return obj.get_subtype_display()
    
    def get_created_by_name(self, obj):
        """Get creator's full name."""
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return "System"
    
    def get_available_subtypes(self, obj):
        """Get available subtypes for the account type."""
        request = self.context.get('request')
        if request and hasattr(request, 'active_branch'):
            account_types = AccountType.objects.filter(
                Q(branch=request.active_branch) | Q(branch__isnull=True),
                category=obj.account_type,
                is_active=True
            )
            return [{'value': at.id, 'label': at.name} for at in account_types]
        return []


class BranchFinanceSettingsSerializer(serializers.ModelSerializer):
    """Serializer for Branch Finance Settings."""
    
    currency_code = serializers.CharField(source='currency.code', read_only=True)
    currency_symbol = serializers.CharField(source='currency.symbol', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    default_receivable_account_name = serializers.CharField(
        source='default_receivable_account.name', 
        read_only=True, 
        allow_null=True
    )
    default_cash_account_name = serializers.CharField(
        source='default_cash_account.name', 
        read_only=True, 
        allow_null=True
    )
    current_academic_year_name = serializers.CharField(
        source='current_academic_year.name', 
        read_only=True, 
        allow_null=True
    )
    
    class Meta:
        model = BranchFinanceSettings
        fields = [
            'id', 'branch', 'branch_name', 'currency', 'currency_code', 'currency_symbol',
            'default_receivable_account', 'default_receivable_account_name',
            'default_cash_account', 'default_cash_account_name',
            'current_academic_year', 'current_academic_year_name',
            'invoice_prefix', 'receipt_prefix', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'created_at', 'updated_at']  
        
class OptionalFeeItemSerializer(serializers.ModelSerializer):
    """Serializer for OptionalFeeItem."""
    
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    income_account_name = serializers.CharField(source='income_account.name', read_only=True)
    income_account_code = serializers.CharField(source='income_account.code', read_only=True)
    
    class Meta:
        model = OptionalFeeItem
        fields = [
            'id', 'income_account', 'income_account_name', 'income_account_code',
            'name', 'description', 'default_amount', 'is_active',
            'branch', 'branch_name', 'created_by', 'created_by_name',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'is_active', 'created_by', 'created_at', 'updated_at']
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return None


class FeeItemSerializer(serializers.ModelSerializer):
    """Serializer for FeeItem."""
    
    session_name = serializers.CharField(source='session.name', read_only=True)
    income_account_name = serializers.CharField(source='income_account.name', read_only=True, allow_null=True)
    optional_fee_item_name = serializers.CharField(source='optional_fee_item.name', read_only=True, allow_null=True)
    
    class Meta:
        model = FeeItem
        fields = [
            'id', 'session', 'session_name', 'name', 'description', 'amount',
            'is_optional', 'order', 'optional_fee_item', 'optional_fee_item_name',
            'income_account', 'income_account_name', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class AcademicSessionSerializer(serializers.ModelSerializer):
    """Serializer for AcademicSession."""
    
    fee_structure_name = serializers.CharField(source='fee_structure.name', read_only=True)
    fee_items = FeeItemSerializer(many=True, read_only=True)
    mandatory_total = serializers.DecimalField(
        source='get_mandatory_total',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    
    class Meta:
        model = AcademicSession
        fields = [
            'id', 'fee_structure', 'fee_structure_name', 'name', 'start_date',
            'end_date', 'order', 'is_active', 'fee_items', 'mandatory_total',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'is_active', 'created_at', 'updated_at']

    def validate(self, data):
        """Validate dates."""
        if data.get('start_date') and data.get('end_date'):
            if data['start_date'] >= data['end_date']:
                raise serializers.ValidationError({
                    'end_date': 'End date must be after start date.'
                })
        return data


class FeeStructureOptionalItemSerializer(serializers.ModelSerializer):
    """Serializer for FeeStructureOptionalItem."""
    
    optional_fee_item_name = serializers.CharField(source='optional_fee_item.name', read_only=True)
    session_name = serializers.CharField(source='session.name', read_only=True, allow_null=True)
    
    class Meta:
        model = FeeStructureOptionalItem
        fields = [
            'id', 'fee_structure', 'optional_fee_item', 'optional_fee_item_name',
            'amount', 'session', 'session_name', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class FeeStructureSerializer(serializers.ModelSerializer):
    """Serializer for FeeStructure."""
    
    academic_year_name = serializers.CharField(source='academic_year.name', read_only=True)
    curriculum_name = serializers.CharField(source='curriculum.name', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    
    sessions = AcademicSessionSerializer(many=True, read_only=True)
    classes_count = serializers.IntegerField(source='get_classes_count', read_only=True)  # Changed
    students_count = serializers.IntegerField(source='get_students_count', read_only=True)
    total_mandatory_fees = serializers.DecimalField(
        source='get_total_mandatory_fees',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    
    # Optional fees at structure level
    structure_optional_items = FeeStructureOptionalItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = FeeStructure
        fields = [
            'id', 'name', 'academic_year', 'academic_year_name', 'curriculum',
            'curriculum_name', 'classes', 'branch', 'branch_name', 'is_active',  # Changed 'classrooms' to 'classes'
            'created_by', 'created_by_name', 'sessions', 'classes_count',  # Changed
            'students_count', 'total_mandatory_fees', 'structure_optional_items',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'is_active', 'created_by', 'created_at', 'updated_at']
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return None


class StudentOptionalFeeSerializer(serializers.ModelSerializer):
    """Serializer for StudentOptionalFee."""
    
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    optional_fee_item_name = serializers.CharField(source='optional_fee_item.name', read_only=True)
    academic_year_name = serializers.CharField(source='academic_year.name', read_only=True)
    session_name = serializers.CharField(source='session.name', read_only=True, allow_null=True)
    assigned_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = StudentOptionalFee
        fields = [
            'id', 'student', 'student_name', 'optional_fee_item', 'optional_fee_item_name',
            'amount', 'academic_year', 'academic_year_name', 'session', 'session_name',
            'is_active', 'assigned_by', 'assigned_by_name', 'assigned_at'
        ]
        read_only_fields = ['id', 'is_active', 'assigned_by', 'assigned_at']
    
    def get_assigned_by_name(self, obj):
        if obj.assigned_by:
            return f"{obj.assigned_by.first_name} {obj.assigned_by.last_name}"
        return None
    

# ===== TAX/VAT SERIALIZER =====

class TaxSerializer(serializers.ModelSerializer):
    """Serializer for Tax/VAT"""
    
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    account_name = serializers.CharField(source='account.name', read_only=True)
    account_code = serializers.CharField(source='account.code', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Tax
        fields = [
            'id', 'name', 'code', 'description', 'tax_type', 'rate',
            'account', 'account_name', 'account_code', 'is_active', 'is_default',
            'branch', 'branch_name', 'created_by', 'created_by_name',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'is_active', 'created_by', 'created_at', 'updated_at']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return None

    def validate_account(self, value):
        """Ensure account is a liability account"""
        if value.account_type != 'liability':
            raise serializers.ValidationError("Tax account must be a liability account.")
        return value


# ===== PAYMENT METHOD SERIALIZER =====

class PaymentMethodSerializer(serializers.ModelSerializer):
    """Serializer for Payment Methods"""
    
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    account_name = serializers.CharField(source='account.name', read_only=True)
    account_code = serializers.CharField(source='account.code', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = PaymentMethod
        fields = [
            'id', 'name', 'code', 'description', 'account', 'account_name', 
            'account_code', 'is_active', 'is_default', 'requires_reference',
            'branch', 'branch_name', 'created_by', 'created_by_name',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'is_active', 'created_by', 'created_at', 'updated_at']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return None


# ===== INVOICE ITEM SERIALIZER =====

class InvoiceItemSerializer(serializers.ModelSerializer):
    """Serializer for Invoice Items"""
    
    fee_item_name = serializers.CharField(source='fee_item.name', read_only=True)
    tax_name = serializers.CharField(source='tax.name', read_only=True)
    
    class Meta:
        model = InvoiceItem
        fields = [
            'id', 'invoice', 'fee_item', 'fee_item_name', 'name', 'description',
            'rate', 'quantity', 'discount_type', 'discount_value', 'discount_amount',
            'discount_reason', 'tax', 'tax_name', 'tax_rate', 'tax_amount',
            'line_total', 'order', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'discount_amount', 'tax_rate', 'tax_amount', 'line_total', 'created_at', 'updated_at']
    
    def validate(self, data):
        """Validate invoice item data"""
        rate = data.get('rate', 0)
        quantity = data.get('quantity', 1)
        discount_value = data.get('discount_value', 0)
        discount_type = data.get('discount_type', 'fixed')
        
        # Validate positive values
        if rate < 0:
            raise serializers.ValidationError({'rate': 'Rate must be positive'})
        if quantity <= 0:
            raise serializers.ValidationError({'quantity': 'Quantity must be greater than zero'})
        
        # Validate discount
        if discount_type == 'percentage' and discount_value > 100:
            raise serializers.ValidationError({'discount_value': 'Percentage discount cannot exceed 100%'})
        
        subtotal = rate * quantity
        if discount_type == 'fixed' and discount_value > subtotal:
            raise serializers.ValidationError({'discount_value': 'Discount cannot exceed line subtotal'})
        
        return data


# ===== INVOICE SERIALIZER =====

class InvoiceSerializer(serializers.ModelSerializer):
    """Serializer for Invoices"""
    
    student_name = serializers.SerializerMethodField()
    student_admission_number = serializers.CharField(source='student.admission_number', read_only=True)
    student_photo = serializers.SerializerMethodField()
    
    classroom_name = serializers.CharField(source='classroom.name', read_only=True)
    classroom_code = serializers.CharField(source='classroom.code', read_only=True)
    
    academic_session_name = serializers.CharField(source='academic_session.name', read_only=True)
    fee_structure_name = serializers.CharField(source='fee_structure.name', read_only=True)
    
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    
    items = InvoiceItemSerializer(many=True, read_only=True)
    receipts = serializers.SerializerMethodField()
    
    class Meta:
        model = Invoice
        fields = [
            'id', 'reference', 'student', 'student_name', 'student_admission_number',
            'student_photo', 'classroom', 'classroom_name', 'classroom_code',
            'academic_session', 'academic_session_name', 'fee_structure', 'fee_structure_name',
            'invoice_date', 'due_date', 'subtotal', 'discount_amount', 'tax_amount',
            'total', 'amount_paid', 'balance', 'status', 'narration', 'notes',
            'branch', 'branch_name', 'created_by', 'created_by_name', 'items','receipts',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'reference', 'subtotal', 'discount_amount', 'tax_amount',
            'total', 'amount_paid', 'balance', 'status', 'branch', 'created_by',
            'created_at', 'updated_at'
        ]
    
    def get_student_name(self, obj):
        return f"{obj.student.first_name} {obj.student.last_name}"
    
    def get_student_photo(self, obj):
        if obj.student.profile_picture:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.student.profile_picture.url)
        return None
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return None
    
    def validate(self, data):
        """Validate invoice data"""
        invoice_date = data.get('invoice_date')
        due_date = data.get('due_date')
        
        # Auto-set invoice_date if not provided
        if not invoice_date:
            data['invoice_date'] = timezone.now().date()
        
        # Auto-set due_date if not provided (30 days from invoice_date)
        if not due_date:
            data['due_date'] = data['invoice_date'] + timedelta(days=30)
        
        # Validate due_date is after invoice_date
        if data['due_date'] <= data['invoice_date']:
            raise serializers.ValidationError({'due_date': 'Due date must be after invoice date'})
        
        # Validate student belongs to classroom
        student = data.get('student')
        classroom = data.get('classroom')
        
        if student and classroom and student.classroom != classroom:
            raise serializers.ValidationError({
                'classroom': f"Student {student} does not belong to classroom {classroom}"
            })
        
        return data
    def get_receipts(self, obj):
        """Get all receipts that have items allocated to this invoice"""
        from .models import ReceiptItem
        
        receipt_items = ReceiptItem.objects.filter(
            invoice=obj
        ).select_related('receipt', 'receipt__payment_method').order_by('-receipt__payment_date')
        
        receipts_data = []
        seen_receipts = set()
        
        for item in receipt_items:
            if item.receipt_id not in seen_receipts:
                seen_receipts.add(item.receipt_id)
                receipts_data.append({
                    'id': item.receipt.id,
                    'reference': item.receipt.reference,
                    'amount_received': str(item.receipt.amount_received),
                    'payment_method_name': item.receipt.payment_method.name,
                    'payment_date': item.receipt.payment_date.isoformat(),
                    'status': item.receipt.status,
                })
        
        return receipts_data


class InvoiceCreateSerializer(serializers.Serializer):
    """Serializer for creating invoices with items"""
    
    student = serializers.IntegerField()
    classroom = serializers.IntegerField()
    academic_session = serializers.IntegerField()
    fee_structure = serializers.IntegerField()
    invoice_date = serializers.DateField(required=False)
    due_date = serializers.DateField(required=False)
    narration = serializers.CharField(required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)
    
    items = serializers.ListField(
        child=serializers.DictField(),
        allow_empty=False
    )
    
    def validate_items(self, items):
        """Validate invoice items"""
        if not items:
            raise serializers.ValidationError("At least one item is required")
        
        for item in items:
            if 'name' not in item or 'rate' not in item:
                raise serializers.ValidationError("Each item must have 'name' and 'rate'")
            
        return items
    
    @transaction.atomic
    def create(self, validated_data):
        """Create invoice with items"""
        request = self.context.get('request')
        # Use safe check for branch
        branch = request.active_branch if request and hasattr(request, 'active_branch') else None
        
        if not branch:
            raise serializers.ValidationError('No active branch found')
        
        # Extract nested data
        items_data = validated_data.pop('items')
        
        # Extract and pop IDs from validated_data
        student_id = validated_data.pop('student')
        classroom_id = validated_data.pop('classroom')
        academic_session_id = validated_data.pop('academic_session')
        fee_structure_id = validated_data.pop('fee_structure')
        
        # Get related objects for *validation* (ensure IDs exist)
        try:
            # We fetch them to validate existence, but will use the IDs for creation below
            Student.objects.get(id=student_id, branch=branch)
            Class.objects.get(id=classroom_id, branch=branch)
            AcademicSession.objects.get(id=academic_session_id)
            FeeStructure.objects.get(id=fee_structure_id, branch=branch)
        except (Student.DoesNotExist, Class.DoesNotExist, AcademicSession.DoesNotExist, FeeStructure.DoesNotExist) as e:
            raise serializers.ValidationError(f"Related object not found: {str(e)}")
        
        # Set defaults
        if 'invoice_date' not in validated_data:
            validated_data['invoice_date'] = timezone.now().date()
        
        if 'due_date' not in validated_data:
            validated_data['due_date'] = validated_data['invoice_date'] + timedelta(days=30)
        
        # ⭐ FIX: Create invoice using foreign key IDs (student_id, etc.)
        # This ensures the created Invoice object holds integer IDs, 
        # which satisfies the IntegerField in this serializer for the response.
        invoice = Invoice.objects.create(
            student_id=student_id,  # ✅ Use ID
            classroom_id=classroom_id,  # ✅ Use ID
            academic_session_id=academic_session_id,  # ✅ Use ID
            fee_structure_id=fee_structure_id,  # ✅ Use ID
            **validated_data, 
            branch=branch,
            created_by=request.user
        )
        
        # Create invoice items
        for item_data in items_data:
            InvoiceItem.objects.create(
                invoice=invoice,
                fee_item_id=item_data.get('fee_item'),
                name=item_data['name'],
                description=item_data.get('description', ''),
                rate=item_data['rate'],
                quantity=item_data.get('quantity', 1),
                discount_type=item_data.get('discount_type', 'fixed'),
                discount_value=item_data.get('discount_value', 0),
                discount_reason=item_data.get('discount_reason', ''),
                tax_id=item_data.get('tax'),
                order=item_data.get('order', 0)
            )
        
        # Call update_totals if it exists on the model
        if hasattr(invoice, 'update_totals'):
            invoice.update_totals() 
            
        # Refresh to get calculated totals
        invoice.refresh_from_db()
        
        return invoice

# ===== RECEIPT ITEM SERIALIZER =====

class ReceiptItemSerializer(serializers.ModelSerializer):
    """Serializer for Receipt Items"""
    
    invoice_reference = serializers.CharField(source='invoice.reference', read_only=True)
    invoice_total = serializers.DecimalField(
        source='invoice.total',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    credit_from_reference = serializers.CharField(
        source='credit_from_receipt.reference',
        read_only=True
    )
    
    invoice_items = serializers.SerializerMethodField()
    
    class Meta:
        model = ReceiptItem
        fields = [
            'id', 'receipt', 'invoice', 'invoice_reference', 'invoice_total',
            'amount', 'is_credit', 'credit_from_receipt', 'credit_from_reference',
            'notes', 'invoice_items',  
            'created_at'
        ]
        read_only_fields = ['id', 'created_at']
    
    def get_invoice_items(self, obj):
        """Get the particulars/items from the invoice"""
        from .models import InvoiceItem
        
        items = InvoiceItem.objects.filter(invoice=obj.invoice).order_by('order')
        
        return [{
            'name': item.name,
            'description': item.description,
            'rate': str(item.rate),
            'quantity': str(item.quantity),
            'line_total': str(item.line_total),
        } for item in items]


# ===== RECEIPT SERIALIZER =====

class ReceiptSerializer(serializers.ModelSerializer):
    """Serializer for Receipts"""
    
    student_name = serializers.SerializerMethodField()
    student_admission_number = serializers.CharField(source='student.admission_number', read_only=True)
    
    payment_method_name = serializers.CharField(source='payment_method.name', read_only=True)
    payment_method_account = serializers.CharField(source='payment_method.account.name', read_only=True)
    
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    
    items = ReceiptItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = Receipt
        fields = [
            'id', 'reference', 'student', 'student_name', 'student_admission_number',
            'amount_received', 'amount_cleared', 'overpayment', 'payment_method',
            'payment_method_name', 'payment_method_account', 'payment_reference',
            'payment_date', 'status', 'narration', 'notes', 'branch', 'branch_name',
            'created_by', 'created_by_name', 'items', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'reference', 'amount_cleared', 'overpayment', 'payment_date',
            'status', 'branch', 'created_by', 'created_at', 'updated_at'
        ]
    
    def get_student_name(self, obj):
        return f"{obj.student.first_name} {obj.student.last_name}"
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return None
    
    def validate(self, data):
        """Validate receipt data"""
        amount_received = data.get('amount_received')
        
        if amount_received <= 0:
            raise serializers.ValidationError({'amount_received': 'Amount must be greater than zero'})
        
        # Validate payment reference if required
        payment_method = data.get('payment_method')
        payment_reference = data.get('payment_reference', '')
        
        if payment_method and payment_method.requires_reference and not payment_reference:
            raise serializers.ValidationError({
                'payment_reference': f'Payment reference is required for {payment_method.name}'
            })
        
        return data


class ReceiptCreateSerializer(serializers.Serializer):
    """Serializer for creating receipts with invoice assignments"""
    
    student = serializers.IntegerField()
    amount_received = serializers.DecimalField(max_digits=10, decimal_places=2)
    payment_method = serializers.IntegerField()
    payment_reference = serializers.CharField(required=False, allow_blank=True)
    narration = serializers.CharField(required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)
    
    # Invoice assignments
    invoice_assignments = serializers.ListField(
        child=serializers.DictField(),
        required=False,
        allow_empty=True
    )
    
    @transaction.atomic
    def create(self, validated_data):
        """Create receipt and assign to invoices"""
        request = self.context.get('request')
        branch = request.active_branch
        
        invoice_assignments = validated_data.pop('invoice_assignments', [])
        
        # Get related objects
        from apps.students.models import Student
        
        try:
            student = Student.objects.get(id=validated_data['student'], branch=branch)
            payment_method = PaymentMethod.objects.get(id=validated_data['payment_method'], branch=branch)
        except (Student.DoesNotExist, PaymentMethod.DoesNotExist) as e:
            raise serializers.ValidationError(str(e))
        
        # Create receipt
        receipt = Receipt.objects.create(
            student=student,
            amount_received=validated_data['amount_received'],
            payment_method=payment_method,
            payment_reference=validated_data.get('payment_reference', ''),
            narration=validated_data.get('narration', ''),
            notes=validated_data.get('notes', ''),
            branch=branch,
            created_by=request.user
        )
        
        # Assign to invoices
        remaining_amount = validated_data['amount_received']
        
        for assignment in invoice_assignments:
            invoice_id = assignment.get('invoice_id')
            amount = Decimal(assignment.get('amount', 0))
            
            if amount <= 0 or amount > remaining_amount:
                continue
            
            try:
                invoice = Invoice.objects.get(id=invoice_id, student=student, branch=branch)
                receipt.assign_to_invoice(invoice, amount)
                remaining_amount -= amount
            except Invoice.DoesNotExist:
                continue
        
        # If no manual assignments, auto-assign to oldest unpaid invoice
        if not invoice_assignments and remaining_amount > 0:
            unpaid_invoices = Invoice.objects.filter(
                student=student,
                branch=branch,
                balance__gt=0
            ).order_by('invoice_date')
            
            for invoice in unpaid_invoices:
                if remaining_amount <= 0:
                    break
                
                amount_to_clear = min(remaining_amount, invoice.balance)
                receipt.assign_to_invoice(invoice, amount_to_clear)
                remaining_amount -= amount_to_clear
        
        # Refresh to get updated amounts
        receipt.refresh_from_db()
        
        return receipt