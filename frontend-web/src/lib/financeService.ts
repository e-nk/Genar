import { api } from './api';

export interface Currency {
  id: number;
  code: string;
  name: string;
  symbol: string;
  is_active: boolean;
  created_at: string;
}

export interface BranchFinanceSettings {
  id: number;
  branch: number;
  branch_name: string;
  currency: number;
  currency_code: string;
  currency_symbol: string;
  default_receivable_account?: number;
  default_receivable_account_name?: string;
  default_cash_account?: number;
  default_cash_account_name?: string;
  invoice_prefix: string;
  receipt_prefix: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentMethod {
  id: number;
  name: string;
  method_type: 'cash' | 'mobile_money' | 'bank' | 'cheque' | 'eft' | 'in_kind';
  method_type_display: string;
  is_active: boolean;
  requires_reference: boolean;
  is_system: boolean;
  branch: number;
  branch_name: string;
  created_at: string;
}

export interface AccountCategory {
  id: number;
  name: string;
  description: string;
  branch: number;
  branch_name: string;
  accounts_count: number;
  created_at: string;
}

export interface AccountType {
  id: number;
  category: 'asset' | 'liability' | 'equity' | 'income' | 'expense';
  category_display: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  is_system: boolean;
  branch?: number;
  branch_name?: string;
  accounts_count: number;
  created_at: string;
  updated_at: string;
}

export interface Account {
  id: number;
  code: string;
  name: string;
  account_type: 'asset' | 'liability' | 'equity' | 'income' | 'expense';
  account_type_display: string;
  account_subtype?: number;  
  account_subtype_name?: string;
  subtype_display?: string;
  parent?: number;
  parent_name?: string;
  parent_code?: string;
  full_path: string;
  children_count: number;
  category?: number;
  category_name?: string;
  description: string;
  balance: string;
  is_active: boolean;
  is_system: boolean;
  branch: number;
  branch_name: string;
  created_by?: number;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
  available_subtypes: { value: number; label: string }[];

  asset_subtype?: string;
  liability_subtype?: string;
  income_subtype?: string;
  expense_subtype?: string;
  equity_subtype?: string;
  asset_subtype_choices?: { value: string; label: string }[];
  liability_subtype_choices?: { value: string; label: string }[];
  income_subtype_choices?: { value: string; label: string }[];
  expense_subtype_choices?: { value: string; label: string }[];
  equity_subtype_choices?: { value: string; label: string }[];
}


export const financeService = {
  // Check if finance is set up
  checkFinanceSetup: async (): Promise<boolean> => {
    try {
      await api.get('/api/school/finance/settings/');
      return true;
    } catch (error) {
      return false;
    }
  },

  // Currencies
  getCurrencies: async (): Promise<Currency[]> => {
    return api.get('/api/school/finance/currencies/');
  },

  // Finance Settings
  getFinanceSettings: async (): Promise<BranchFinanceSettings> => {
    return api.get('/api/school/finance/settings/');
  },

  createFinanceSettings: async (data: {
    currency: number;
    invoice_prefix: string;
    receipt_prefix: string;
  }): Promise<BranchFinanceSettings> => {
    return api.post('/api/school/finance/settings/', data);
  },

  updateFinanceSettings: async (
    id: number,
    data: Partial<BranchFinanceSettings>
  ): Promise<BranchFinanceSettings> => {
    return api.patch(`/api/school/finance/settings/${id}/`, data);
  },

  // Payment Methods
  getPaymentMethods: async (): Promise<PaymentMethod[]> => {
    return api.get('/api/school/finance/payment-methods/');
  },

  createPaymentMethod: async (data: Partial<PaymentMethod>): Promise<PaymentMethod> => {
    return api.post('/api/school/finance/payment-methods/', data);
  },

  updatePaymentMethod: async (
    id: number,
    data: Partial<PaymentMethod>
  ): Promise<PaymentMethod> => {
    return api.patch(`/api/school/finance/payment-methods/${id}/`, data);
  },

  deletePaymentMethod: async (id: number): Promise<void> => {
    return api.delete(`/api/school/finance/payment-methods/${id}/`);
  },

  // Account Categories
  getAccountCategories: async (): Promise<AccountCategory[]> => {
    return api.get('/api/school/finance/account-categories/');
  },

  createAccountCategory: async (
    data: Partial<AccountCategory>
  ): Promise<AccountCategory> => {
    return api.post('/api/school/finance/account-categories/', data);
  },

  updateAccountCategory: async (
    id: number,
    data: Partial<AccountCategory>
  ): Promise<AccountCategory> => {
    return api.patch(`/api/school/finance/account-categories/${id}/`, data);
  },

  deleteAccountCategory: async (id: number): Promise<void> => {
    return api.delete(`/api/school/finance/account-categories/${id}/`);
  },

	// Account Types
  getAccountTypes: async (params?: {
    category?: string;
    is_active?: boolean;
  }): Promise<AccountType[]> => {
    const queryParams = new URLSearchParams();
    if (params?.category) queryParams.append('category', params.category);
    if (params?.is_active !== undefined) queryParams.append('is_active', params.is_active.toString());

    const query = queryParams.toString();
    return api.get(`/api/school/finance/account-types/${query ? `?${query}` : ''}`);
  },

  createAccountType: async (data: Partial<AccountType>): Promise<AccountType> => {
    return api.post('/api/school/finance/account-types/', data);
  },

  updateAccountType: async (id: number, data: Partial<AccountType>): Promise<AccountType> => {
    return api.patch(`/api/school/finance/account-types/${id}/`, data);
  },

  deleteAccountType: async (id: number): Promise<void> => {
    return api.delete(`/api/school/finance/account-types/${id}/`);
  },
	
 // Accounts (Chart of Accounts)
  getAccounts: async (params?: {
			account_type?: string;
			category?: number;
			is_active?: boolean;
			parent_only?: boolean;
			search?: string;
		}): Promise<Account[]> => {
			const queryParams = new URLSearchParams();
			if (params?.account_type) queryParams.append('account_type', params.account_type);
			if (params?.category) queryParams.append('category', params.category.toString());
			if (params?.is_active !== undefined) queryParams.append('is_active', params.is_active.toString());
			if (params?.parent_only !== undefined) queryParams.append('parent_only', params.parent_only.toString());
			if (params?.search) queryParams.append('search', params.search);

			const query = queryParams.toString();
			return api.get(`/api/school/finance/accounts/${query ? `?${query}` : ''}`);
	},

  getParentAccounts: async (accountType?: string): Promise<Account[]> => {
    const query = accountType ? `?account_type=${accountType}` : '';
    return api.get(`/api/school/finance/accounts/parent_accounts/${query}`);
  },

  getSubAccounts: async (accountId: number): Promise<Account[]> => {
    return api.get(`/api/school/finance/accounts/${accountId}/sub_accounts/`);
  },

  getAccountTransactions: async (accountId: number): Promise<any> => {
    return api.get(`/api/school/finance/accounts/${accountId}/transactions/`);
  },

  getAccountStatement: async (accountId: number): Promise<any> => {
    return api.get(`/api/school/finance/accounts/${accountId}/statement/`);
  },

  createAccount: async (data: Partial<Account>): Promise<Account> => {
    return api.post('/api/school/finance/accounts/', data);
  },

  updateAccount: async (id: number, data: Partial<Account>): Promise<Account> => {
    return api.patch(`/api/school/finance/accounts/${id}/`, data);
  },

  deleteAccount: async (id: number): Promise<void> => {
    return api.delete(`/api/school/finance/accounts/${id}/`);
  },
};