'use client';

import Select from 'react-select';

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
            backgroundColor: '#3b82f6',
            borderRadius: '6px',
            padding: '2px',
            margin: '2px',
          }),
          multiValueLabel: (base) => ({
            ...base,
            color: 'white',
            fontSize: '0.875rem',
            padding: '2px 6px',
          }),
          multiValueRemove: (base) => ({
            ...base,
            color: 'white',
            cursor: 'pointer',
            ':hover': {
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              color: 'white',
            },
          }),
        }}
      />
    </div>
  );
}
