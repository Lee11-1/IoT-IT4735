import React from 'react';
import { Input, Select, Button, Space, Row, Col } from 'antd';
import { SearchOutlined, ClearOutlined, PlusOutlined } from '@ant-design/icons';

export interface FilterField {
  name: string;
  label: string;
  type: 'text' | 'select' | 'date';
  placeholder?: string;
  options?: Array<{ label: string; value: string }>;
}

export interface FilterValues {
  [key: string]: string | undefined;
}

interface FilterProps {
  fields: FilterField[];
  onFilter: (values: FilterValues) => void;
  onReset: () => void;
  onCreate?: () => void;
}

const Filter: React.FC<FilterProps> = ({ fields, onFilter, onReset, onCreate }) => {
  const [filterValues, setFilterValues] = React.useState<FilterValues>({});

  const handleChange = (fieldName: string, value: string) => {
    setFilterValues(prev => ({
      ...prev,
      [fieldName]: value
    }));
  };

  const handleFilter = () => {
    onFilter(filterValues);
  };

  const handleReset = () => {
    setFilterValues({});
    onReset();
  };

  return (
    <div style={{ marginBottom: 16, padding: '12px', backgroundColor: '#fafafa', borderRadius: 4 }}>
      <Row gutter={[16, 16]} justify="space-between" align="middle">
        <Col flex="auto">
          <Row gutter={[16, 16]}>
            {fields.map(field => (
              <Col key={field.name} xs={24} sm={12} md={8} lg={6}>
                {field.type === 'text' && (
                  <Input
                    placeholder={field.placeholder || field.label}
                    value={filterValues[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    prefix={<SearchOutlined />}
                  />
                )}
                {field.type === 'select' && (
                  <Select
                    placeholder={field.placeholder || field.label}
                    value={filterValues[field.name] || undefined}
                    onChange={(value) => handleChange(field.name, value)}
                    options={field.options}
                    allowClear
                  />
                )}
              </Col>
            ))}
            <Col xs={24} sm={12} md={8} lg={6}>
              <Space>
                <Button type="primary" icon={<SearchOutlined />} onClick={handleFilter}>
                  Filter
                </Button>
                <Button icon={<ClearOutlined />} onClick={handleReset}>
                  Reset
                </Button>
              </Space>
            </Col>
          </Row>
        </Col>
        {onCreate && (
          <Col xs={24} sm={12} md={6} lg={4} style={{ textAlign: 'right' }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={onCreate}>
              Create
            </Button>
          </Col>
        )}
      </Row>
    </div>
  );
};

export default Filter;