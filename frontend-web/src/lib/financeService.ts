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
	current_academic_year?: number;  
  current_academic_year_name?: string;  
  receipt_prefix: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentMethod {
  id: number;
  name: string;
  code: string;
  description: string;
  account: number;
  account_name: string;
  account_code: string;
  is_active: boolean;
  is_default: boolean;
  requires_reference: boolean;
  branch: number;
  branch_name: string;
  created_by?: number;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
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

export interface OptionalFeeItem {
  id: number;
  name: string;
  description: string;
  default_amount: string;
  is_active: boolean;
  branch: number;
  branch_name: string;
	income_account?: number;
	income_account_name?: string;
	income_account_code?: string;
  created_by?: number;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
}

export interface FeeItem {
  id: number;
  session: number;
  session_name: string;
  name: string;
  description: string;
  amount: string;
  is_optional: boolean;
  order: number;
  optional_fee_item?: number;
  optional_fee_item_name?: string;
  income_account?: number;
  income_account_name?: string;
  created_at: string;
  updated_at: string;
}

export interface AcademicSession {
  id: number;
  fee_structure: number;
  fee_structure_name: string;
  name: string;
  start_date: string;
  end_date: string;
  order: number;
  is_active: boolean;
  fee_items: FeeItem[];
  mandatory_total: string;
  created_at: string;
  updated_at: string;
}

export interface FeeStructureOptionalItem {
  id: number;
  fee_structure: number;
  optional_fee_item: number;
  optional_fee_item_name: string;
  amount: string;
  session?: number;
  session_name?: string;
  created_at: string;
}

export interface FeeStructure {
  id: number;
  name: string;
  description?: string;
  academic_year: number;
  academic_year_name: string;
  curriculum: number;
  curriculum_name: string;
  classes: number[]; 
  branch: number;
  branch_name: string;
  is_active: boolean;
  created_by?: number;
  created_by_name?: string;
  sessions: AcademicSession[];
  classes_count: number;
  students_count: number;
  total_mandatory_fees: string;
  structure_optional_items: FeeStructureOptionalItem[];
  created_at: string;
  updated_at: string;
}

export interface StudentOptionalFee {
  id: number;
  student: number;
  student_name: string;
  optional_fee_item: number;
  optional_fee_item_name: string;
  amount: string;
  academic_year: number;
  academic_year_name: string;
  session?: number;
  session_name?: string;
  is_active: boolean;
  assigned_by?: number;
  assigned_by_name?: string;
  assigned_at: string;
}

export interface Tax {
  id: number;
  name: string;
  code: string;
  description: string;
  tax_type: 'sales' | 'purchase';
  rate: number;
  account: number;
  account_name: string;
  account_code: string;
  is_active: boolean;
  is_default: boolean;
  branch: number;
  branch_name: string;
  created_by: number;
  created_by_name: string;
  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  id: number;
  invoice: number;
  fee_item?: number;
  fee_item_name?: string;
  name: string;
  description: string;
  rate: number;
  quantity: number;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  discount_amount: number;
  discount_reason: string;
  tax?: number;
  tax_name?: string;
  tax_rate: number;
  tax_amount: number;
  line_total: number;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: number;
  reference: string;
  student: number;
  student_name: string;
  student_admission_number: string;
  student_photo?: string;
  classroom: number;
  classroom_name: string;
  classroom_code: string;
  academic_session: number;
  academic_session_name: string;
  fee_structure: number;
  fee_structure_name: string;
  invoice_date: string;
  due_date: string;
  subtotal: string;
  discount_amount: string;
  tax_amount: string;
  total: string;
  amount_paid: string;
  balance: string;
  status: 'unpaid' | 'uncleared' | 'paid';
  narration: string;
  notes: string;
  branch: number;
  branch_name: string;
  created_by: number;
  created_by_name: string;
  items: InvoiceItem[];
  created_at: string;
  updated_at: string;
}

export interface ReceiptItem {
  id: number;
  receipt: number;
  invoice: number;
  invoice_reference: string;
  invoice_total: string;
  amount: string;
  is_credit: boolean;
  credit_from_receipt?: number;
  credit_from_reference?: string;
  notes: string;
  created_at: string;
}

export interface Receipt {
  id: number;
  reference: string;
  student: number;
  student_name: string;
  student_admission_number: string;
  amount_received: string;
  amount_cleared: string;
  overpayment: string;
  payment_method: number;
  payment_method_name: string;
  payment_method_account: string;
  payment_reference: string;
  payment_date: string;
  status: 'pending' | 'complete';
  narration: string;
  notes: string;
  branch: number;
  branch_name: string;
  created_by: number;
  created_by_name: string;
  items: ReceiptItem[];
  created_at: string;
  updated_at: string;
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
  getPaymentMethods: async (params?: { is_active?: boolean }): Promise<PaymentMethod[]> => {
  const queryParams = new URLSearchParams();
  if (params?.is_active !== undefined) queryParams.append('is_active', String(params.is_active));
  
  const url = `/api/school/finance/payment-methods${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
  return api.get<PaymentMethod[]>(url);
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


	// Optional Fee Items
	getOptionalFeeItems: async (params?: {
    is_active?: boolean;
    search?: string;
  }): Promise<OptionalFeeItem[]> => {
    const queryParams = new URLSearchParams();
    if (params?.is_active !== undefined) queryParams.append('is_active', params.is_active.toString());
    if (params?.search) queryParams.append('search', params.search);

    const query = queryParams.toString();
    return api.get(`/api/school/finance/optional-fee-items/${query ? `?${query}` : ''}`);
  },

  createOptionalFeeItem: async (data: Partial<OptionalFeeItem>): Promise<OptionalFeeItem> => {
    return api.post('/api/school/finance/optional-fee-items/', data);
  },

  updateOptionalFeeItem: async (id: number, data: Partial<OptionalFeeItem>): Promise<OptionalFeeItem> => {
    return api.patch(`/api/school/finance/optional-fee-items/${id}/`, data);
  },

  deleteOptionalFeeItem: async (id: number): Promise<void> => {
    return api.delete(`/api/school/finance/optional-fee-items/${id}/`);
  },

  // Fee Structures
  getFeeStructures: async (params?: {
    academic_year?: number;
    curriculum?: number;
    is_active?: boolean;
    search?: string;
  }): Promise<FeeStructure[]> => {
    const queryParams = new URLSearchParams();
    if (params?.academic_year) queryParams.append('academic_year', params.academic_year.toString());
    if (params?.curriculum) queryParams.append('curriculum', params.curriculum.toString());
    if (params?.is_active !== undefined) queryParams.append('is_active', params.is_active.toString());
    if (params?.search) queryParams.append('search', params.search);

    const query = queryParams.toString();
    return api.get(`/api/school/finance/fee-structures/${query ? `?${query}` : ''}`);
  },

  getFeeStructure: async (id: number): Promise<FeeStructure> => {
    return api.get(`/api/school/finance/fee-structures/${id}/`);
  },

  createFeeStructure: async (data: Partial<FeeStructure>): Promise<FeeStructure> => {
    return api.post('/api/school/finance/fee-structures/', data);
  },

  updateFeeStructure: async (id: number, data: Partial<FeeStructure>): Promise<FeeStructure> => {
    return api.patch(`/api/school/finance/fee-structures/${id}/`, data);
  },

  deleteFeeStructure: async (id: number): Promise<void> => {
    return api.delete(`/api/school/finance/fee-structures/${id}/`);
  },

  copyFromStructure: async (feeStructureId: number, sourceSessionId: number, targetSessionId: number): Promise<any> => {
    return api.post(`/api/school/finance/fee-structures/${feeStructureId}/copy_from_structure/`, {
      source_session_id: sourceSessionId,
      target_session_id: targetSessionId,
    });
  },

  getFeeStructureStatistics: async (id: number): Promise<any> => {
    return api.get(`/api/school/finance/fee-structures/${id}/statistics/`);
  },

  // Academic Sessions
  getAcademicSessions: async (params?: {
    fee_structure?: number;
    is_active?: boolean;
  }): Promise<AcademicSession[]> => {
    const queryParams = new URLSearchParams();
    if (params?.fee_structure) queryParams.append('fee_structure', params.fee_structure.toString());
    if (params?.is_active !== undefined) queryParams.append('is_active', params.is_active.toString());

    const query = queryParams.toString();
    return api.get(`/api/school/finance/academic-sessions/${query ? `?${query}` : ''}`);
  },

  createAcademicSession: async (data: Partial<AcademicSession>): Promise<AcademicSession> => {
    return api.post('/api/school/finance/academic-sessions/', data);
  },

  updateAcademicSession: async (id: number, data: Partial<AcademicSession>): Promise<AcademicSession> => {
    return api.patch(`/api/school/finance/academic-sessions/${id}/`, data);
  },

  deleteAcademicSession: async (id: number): Promise<void> => {
    return api.delete(`/api/school/finance/academic-sessions/${id}/`);
  },

  getSessionFeeItems: async (sessionId: number): Promise<any> => {
    return api.get(`/api/school/finance/academic-sessions/${sessionId}/fee_items/`);
  },

  // Fee Items
  getFeeItems: async (params?: {
    session?: number;
    is_optional?: boolean;
  }): Promise<FeeItem[]> => {
    const queryParams = new URLSearchParams();
    if (params?.session) queryParams.append('session', params.session.toString());
    if (params?.is_optional !== undefined) queryParams.append('is_optional', params.is_optional.toString());

    const query = queryParams.toString();
    return api.get(`/api/school/finance/fee-items/${query ? `?${query}` : ''}`);
  },

  createFeeItem: async (data: Partial<FeeItem>): Promise<FeeItem> => {
    return api.post('/api/school/finance/fee-items/', data);
  },

  updateFeeItem: async (id: number, data: Partial<FeeItem>): Promise<FeeItem> => {
    return api.patch(`/api/school/finance/fee-items/${id}/`, data);
  },

  deleteFeeItem: async (id: number): Promise<void> => {
    return api.delete(`/api/school/finance/fee-items/${id}/`);
  },

  bulkCreateFeeItems: async (sessionId: number, feeItems: Partial<FeeItem>[]): Promise<any> => {
    return api.post('/api/school/finance/fee-items/bulk_create/', {
      session_id: sessionId,
      fee_items: feeItems,
    });
  },

  // Student Optional Fees
  getStudentOptionalFees: async (params?: {
    student?: number;
    academic_year?: number;
    is_active?: boolean;
  }): Promise<StudentOptionalFee[]> => {
    const queryParams = new URLSearchParams();
    if (params?.student) queryParams.append('student', params.student.toString());
    if (params?.academic_year) queryParams.append('academic_year', params.academic_year.toString());
    if (params?.is_active !== undefined) queryParams.append('is_active', params.is_active.toString());

    const query = queryParams.toString();
    return api.get(`/api/school/finance/student-optional-fees/${query ? `?${query}` : ''}`);
  },

  assignStudentOptionalFee: async (data: Partial<StudentOptionalFee>): Promise<StudentOptionalFee> => {
    return api.post('/api/school/finance/student-optional-fees/', data);
  },

  bulkAssignOptionalFees: async (
    studentIds: number[],
    optionalFeeItemId: number,
    amount: string,
    academicYearId: number,
    sessionId?: number
  ): Promise<any> => {
    return api.post('/api/school/finance/student-optional-fees/bulk_assign/', {
      student_ids: studentIds,
      optional_fee_item_id: optionalFeeItemId,
      amount,
      academic_year_id: academicYearId,
      session_id: sessionId,
    });
  },

  deleteStudentOptionalFee: async (id: number): Promise<void> => {
    return api.delete(`/api/school/finance/student-optional-fees/${id}/`);
  },



 // ===== TAX METHODS =====
  
  getTaxes: async (params?: { tax_type?: string; is_active?: boolean }): Promise<Tax[]> => {
    const queryParams = new URLSearchParams();
    if (params?.tax_type) queryParams.append('tax_type', params.tax_type);
    if (params?.is_active !== undefined) queryParams.append('is_active', String(params.is_active));
    
    const url = `/api/school/finance/taxes${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return api.get<Tax[]>(url);
  },
  
  getTax: async (id: number): Promise<Tax> => {
    return api.get<Tax>(`/api/school/finance/taxes/${id}/`);
  },
  
  createTax: async (data: Partial<Tax>): Promise<Tax> => {
    return api.post<Tax>('/api/school/finance/taxes/', data);
  },
  
  updateTax: async (id: number, data: Partial<Tax>): Promise<Tax> => {
    return api.patch<Tax>(`/api/school/finance/taxes/${id}/`, data);
  },
  
  deleteTax: async (id: number): Promise<void> => {
    return api.delete(`/api/school/finance/taxes/${id}/`);
  },
  
  // ===== INVOICE METHODS =====
  
  getInvoices: async (params?: {
    student?: number;
    classroom?: number;
    academic_session?: number;
    status?: string;
    start_date?: string;
    end_date?: string;
    search?: string;
  }): Promise<Invoice[]> => {
    const queryParams = new URLSearchParams();
    if (params?.student) queryParams.append('student', String(params.student));
    if (params?.classroom) queryParams.append('classroom', String(params.classroom));
    if (params?.academic_session) queryParams.append('academic_session', String(params.academic_session));
    if (params?.status) queryParams.append('status', params.status);
    if (params?.start_date) queryParams.append('start_date', params.start_date);
    if (params?.end_date) queryParams.append('end_date', params.end_date);
    if (params?.search) queryParams.append('search', params.search);
    
    const url = `/api/school/finance/invoices${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return api.get<Invoice[]>(url);
  },
  
  getInvoice: async (id: number): Promise<Invoice> => {
    return api.get<Invoice>(`/api/school/finance/invoices/${id}/`);
  },
  
  createInvoice: async (data: {
    student: number;
    classroom: number;
    academic_session: number;
    fee_structure: number;
    invoice_date?: string;
    due_date?: string;
    narration?: string;
    notes?: string;
    items: Array<{
      fee_item?: number;
      name: string;
      description?: string;
      rate: number;
      quantity?: number;
      discount_type?: 'percentage' | 'fixed';
      discount_value?: number;
      discount_reason?: string;
      tax?: number;
      order?: number;
    }>;
  }): Promise<Invoice> => {
    return api.post<Invoice>('/api/school/finance/invoices/', data);
  },
  
  updateInvoice: async (id: number, data: Partial<Invoice>): Promise<Invoice> => {
    return api.patch<Invoice>(`/api/school/finance/invoices/${id}/`, data);
  },
  
  deleteInvoice: async (id: number): Promise<void> => {
    return api.delete(`/api/school/finance/invoices/${id}/`);
  },
  
  recordPayment: async (invoiceId: number, data: {
    amount: number;
    payment_method: number;
    payment_reference?: string;
    notes?: string;
  }): Promise<{ receipt: Receipt; invoice: Invoice }> => {
    return api.post(`/api/school/finance/invoices/${invoiceId}/record_payment/`, data);
  },
  
  bulkGenerateInvoices: async (data: {
    classroom: number;
    academic_session: number;
    fee_structure: number;
    invoice_date?: string;
    due_date?: string;
  }): Promise<{ invoices: Invoice[]; count: number }> => {
    return api.post('/api/school/finance/invoices/bulk_generate/', data);
  },
  
  getInvoiceSummary: async (): Promise<{
    total_invoices: number;
    unpaid: number;
    uncleared: number;
    paid: number;
    total_amount: number;
    total_paid: number;
    total_balance: number;
  }> => {
    return api.get('/api/school/finance/invoices/summary/');
  },

	getStudentPendingInvoices: async (studentId: number): Promise<{ 
		invoices: Invoice[]; 
		count: number;
		available_credit: string;  
		has_credit: boolean;     
	}> => {
		return api.get(`/api/school/finance/invoices/student_pending/?student=${studentId}`);
	},
	
  
  // ===== RECEIPT METHODS =====
  
  getReceipts: async (params?: {
    student?: number;
    status?: string;
    start_date?: string;
    end_date?: string;
    search?: string;
  }): Promise<Receipt[]> => {
    const queryParams = new URLSearchParams();
    if (params?.student) queryParams.append('student', String(params.student));
    if (params?.status) queryParams.append('status', params.status);
    if (params?.start_date) queryParams.append('start_date', params.start_date);
    if (params?.end_date) queryParams.append('end_date', params.end_date);
    if (params?.search) queryParams.append('search', params.search);
    
    const url = `/api/school/finance/receipts${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    return api.get<Receipt[]>(url);
  },
  
  getReceipt: async (id: number): Promise<Receipt> => {
    return api.get<Receipt>(`/api/school/finance/receipts/${id}/`);
  },
  
  createReceipt: async (data: {
    student: number;
    amount_received: number;
    payment_method: number;
    payment_reference?: string;
    narration?: string;
    notes?: string;
    invoice_assignments?: Array<{
      invoice_id: number;
      amount: number;
    }>;
  }): Promise<Receipt> => {
    return api.post<Receipt>('/api/school/finance/receipts/', data);
  },
  
  assignCredit: async (receiptId: number, data: {
    invoice_id: number;
    amount: number;
  }): Promise<{ receipt: Receipt; invoice: Invoice }> => {
    return api.post(`/api/school/finance/receipts/${receiptId}/assign_credit/`, data);
  },
  
  getReceiptSummary: async (): Promise<{
    total_receipts: number;
    pending: number;
    complete: number;
    total_received: number;
    total_cleared: number;
    total_overpayment: number;
  }> => {
    return api.get('/api/school/finance/receipts/summary/');
  },

	
};