from rest_framework import serializers
from .models import (
    Currency,
    PaymentMethod,
    AccountCategory,
    Account,
    BranchFinanceSettings
)


class CurrencySerializer(serializers.ModelSerializer):
    """Serializer for Currency model."""
    
    class Meta:
        model = Currency
        fields = ['id', 'code', 'name', 'symbol', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']


class PaymentMethodSerializer(serializers.ModelSerializer):
    """Serializer for Payment Method model."""
    
    method_type_display = serializers.CharField(source='get_method_type_display', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    
    class Meta:
        model = PaymentMethod
        fields = [
            'id', 'name', 'method_type', 'method_type_display', 
            'is_active', 'requires_reference', 'is_system',
            'branch', 'branch_name', 'created_at'
        ]
        read_only_fields = ['id', 'branch', 'is_system', 'created_at']  # Added 'branch'
    
    def validate(self, data):
        """Prevent deletion of system payment methods."""
        if self.instance and self.instance.is_system:
            if not data.get('is_active', True):
                raise serializers.ValidationError(
                    "Cannot deactivate system payment methods."
                )
        return data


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


class AccountSerializer(serializers.ModelSerializer):
    """Serializer for Account model with hierarchical support."""
    
    account_type_display = serializers.CharField(source='get_account_type_display', read_only=True)
    subtype_display = serializers.SerializerMethodField()
    category_name = serializers.CharField(source='category.name', read_only=True, allow_null=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    parent_name = serializers.CharField(source='parent.name', read_only=True, allow_null=True)
    parent_code = serializers.CharField(source='parent.code', read_only=True, allow_null=True)
    full_path = serializers.CharField(source='get_full_path', read_only=True)
    children_count = serializers.IntegerField(source='get_children_count', read_only=True)
    
    # Available subtypes based on account type
    asset_subtype_choices = serializers.SerializerMethodField()
    liability_subtype_choices = serializers.SerializerMethodField()
    income_subtype_choices = serializers.SerializerMethodField()
    expense_subtype_choices = serializers.SerializerMethodField()
    equity_subtype_choices = serializers.SerializerMethodField()
    
    class Meta:
        model = Account
        fields = [
            'id', 'code', 'name', 'account_type', 'account_type_display',
            'asset_subtype', 'liability_subtype', 'income_subtype', 'expense_subtype', 'equity_subtype',
            'subtype_display', 'parent', 'parent_name', 'parent_code', 'full_path', 'children_count',
            'category', 'category_name', 'description', 'balance',
            'is_active', 'is_system', 'branch', 'branch_name', 'created_by', 'created_by_name',
            'created_at', 'updated_at',
            'asset_subtype_choices', 'liability_subtype_choices', 'income_subtype_choices',
            'expense_subtype_choices', 'equity_subtype_choices'
        ]
        read_only_fields = ['id', 'branch', 'balance', 'is_system', 'created_by', 'created_at', 'updated_at']
    
    def get_subtype_display(self, obj):
        """Get display name for subtype."""
        return obj.get_subtype_display()
    
    def get_created_by_name(self, obj):
        """Get creator's full name."""
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return "System"
    
    def get_asset_subtype_choices(self, obj):
        """Get asset subtype choices."""
        return [{'value': code, 'label': name} for code, name in Account.ASSET_SUBTYPES]
    
    def get_liability_subtype_choices(self, obj):
        """Get liability subtype choices."""
        return [{'value': code, 'label': name} for code, name in Account.LIABILITY_SUBTYPES]
    
    def get_income_subtype_choices(self, obj):
        """Get income subtype choices."""
        return [{'value': code, 'label': name} for code, name in Account.INCOME_SUBTYPES]
    
    def get_expense_subtype_choices(self, obj):
        """Get expense subtype choices."""
        return [{'value': code, 'label': name} for code, name in Account.EXPENSE_SUBTYPES]
    
    def get_equity_subtype_choices(self, obj):
        """Get equity subtype choices."""
        return [{'value': code, 'label': name} for code, name in Account.EQUITY_SUBTYPES]
    
    def validate_code(self, value):
        """Validate account code uniqueness within branch."""
        request = self.context.get('request')
        if request and hasattr(request, 'active_branch'):
            branch = request.active_branch
            
            # Check if code already exists (excluding current instance during update)
            if self.instance:
                if Account.objects.filter(code=value, branch=branch).exclude(pk=self.instance.pk).exists():
                    raise serializers.ValidationError(
                        f"Account with code '{value}' already exists in this branch."
                    )
            else:
                if Account.objects.filter(code=value, branch=branch).exists():
                    raise serializers.ValidationError(
                        f"Account with code '{value}' already exists in this branch."
                    )
        return value
    
    def validate(self, data):
        """Validate account data based on type."""
        account_type = data.get('account_type', getattr(self.instance, 'account_type', None))
        
        # Ensure correct subtype is set for account type
        if account_type == 'asset' and not data.get('asset_subtype'):
            raise serializers.ValidationError({
                'asset_subtype': 'Asset subtype is required for asset accounts.'
            })
        elif account_type == 'liability' and not data.get('liability_subtype'):
            raise serializers.ValidationError({
                'liability_subtype': 'Liability subtype is required for liability accounts.'
            })
        elif account_type == 'income' and not data.get('income_subtype'):
            raise serializers.ValidationError({
                'income_subtype': 'Income subtype is required for income accounts.'
            })
        elif account_type == 'expense' and not data.get('expense_subtype'):
            raise serializers.ValidationError({
                'expense_subtype': 'Expense subtype is required for expense accounts.'
            })
        
        # Validate parent account
        parent = data.get('parent')
        if parent:
            # Ensure parent has same account type
            if parent.account_type != account_type:
                raise serializers.ValidationError({
                    'parent': 'Sub-account must have the same account type as parent.'
                })
            
            # Ensure parent is in same branch
            request = self.context.get('request')
            if request and hasattr(request, 'active_branch'):
                if parent.branch != request.active_branch:
                    raise serializers.ValidationError({
                        'parent': 'Parent account must be in the same branch.'
                    })
        
        # Prevent deletion of system accounts
        if self.instance and self.instance.is_system:
            if not data.get('is_active', True):
                raise serializers.ValidationError(
                    "Cannot deactivate system accounts."
                )
        
        return data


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
    
    class Meta:
        model = BranchFinanceSettings
        fields = [
            'id', 'branch', 'branch_name', 'currency', 'currency_code', 'currency_symbol',
            'default_receivable_account', 'default_receivable_account_name',
            'default_cash_account', 'default_cash_account_name',
            'invoice_prefix', 'receipt_prefix', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'created_at', 'updated_at']  