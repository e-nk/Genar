'use client';

import Select from 'react-select';

interface Option {
  value: string | number;
  label: string;
}

interface SearchableSelectProps {
  options: Option[];
  value: string | number;
  onChange: (value: string | number) => void;
  placeholder?: string;
  isDisabled?: boolean;
}

export default function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Search...',
  isDisabled = false,
}: SearchableSelectProps) {
  const selectedOption = options.find((opt) => opt.value === value) || null;

  return (
    <Select
      options={options}
      value={selectedOption}
      onChange={(option) => option && onChange(option.value)}
      placeholder={placeholder}
      isSearchable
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
      }}
    />
  );
}