'use client';

import Select from 'react-select';
import { X } from 'lucide-react';

interface Option {
  value: string | number;
  label: string;
}

interface SearchableMultiSelectProps {
  options: Option[];
  value: (string | number)[];
  onChange: (values: (string | number)[]) => void;
  placeholder?: string;
  isDisabled?: boolean;
}

export default function SearchableMultiSelect({
  options,
  value,
  onChange,
  placeholder = 'Search and select...',
  isDisabled = false,
}: SearchableMultiSelectProps) {
  const selectedOptions = options.filter((opt) => value.includes(opt.value));

  const handleChange = (newValue: any) => {
    const values = newValue ? newValue.map((item: any) => item.value) : [];
    onChange(values);
  };

  const handleRemove = (valueToRemove: string | number) => {
    onChange(value.filter(v => v !== valueToRemove));
  };

  return (
    <div>
      <Select
        options={options}
        value={selectedOptions}
        onChange={handleChange}
        placeholder={placeholder}
        isSearchable
        isMulti
        isDisabled={isDisabled}
        className="text-sm"
        classNamePrefix="select"
        styles={{
          control: (base) => ({
            ...base,
            minHeight: '40px',
            fontSize: '0.875rem',
            borderColor: '#d1d5db',
            '&:hover': {
              borderColor: '#9ca3af',
            },
            '&:focus': {
              borderColor: '#3b82f6',
              boxShadow: '0 0 0 1px #3b82f6',
            },
          }),
          option: (base, state) => ({
            ...base,
            fontSize: '0.875rem',
            padding: '8px 12px',
            backgroundColor: state.isSelected
              ? '#1E293B'
              : state.isFocused
              ? '#f3f4f6'
              : 'white',
            color: state.isSelected ? 'white' : '#374151',
            cursor: 'pointer',
            '&:active': {
              backgroundColor: '#1E293B',
            },
          }),
          menu: (base) => ({
            ...base,
            fontSize: '0.875rem',
            maxHeight: '300px',
            overflowY: 'auto',
            zIndex: 9999,
          }),
          menuList: (base) => ({
            ...base,
            maxHeight: '300px',
            overflowY: 'auto',
            padding: '4px 0',
          }),
          valueContainer: (base) => ({
            ...base,
            padding: '2px 8px',
          }),
          multiValue: (base) => ({
            ...base,
            display: 'none', // Hide the default chips in the select box
          }),
        }}
      />

      {/* Custom chip display below the select */}
      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {selectedOptions.map((option) => (
            <div
              key={option.value}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium"
              style={{ backgroundColor: '#3b82f6', color: 'white' }}
            >
              <span>{option.label}</span>
              <button
                type="button"
                onClick={() => handleRemove(option.value)}
                className="hover:bg-white/20 rounded-full p-0.5 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
