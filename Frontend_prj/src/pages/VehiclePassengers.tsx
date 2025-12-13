import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Button, message, DatePicker, Space, Table } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { getPassengerCount, getPassengerHistory } from '../services/passengers';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';

const VehiclePassengers: React.FC = () => {
    const { id } = useParams();
    const vehicleId = Number(id);
    const navigate = useNavigate();

    const [current, setCurrent] = useState<number>(0);
    const [totalIn, setTotalIn] = useState<number>(0);
    const [totalOut, setTotalOut] = useState<number>(0);
    const [history, setHistory] = useState<Array<{ time: string; count: number }>>([]);
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState<string>(() =>dayjs().format('YYYY-MM-DD'));
    const [endDate, setEndDate] = useState<string>(() =>dayjs().format('YYYY-MM-DD'));
    const [historyLoading, setHistoryLoading] = useState(false);

    const labelStyle = {
        padding: '5px 0',
        textAlign: 'left',
    };
    const valueStyle = {
        padding: '5px 0',
        textAlign: 'left',
        fontWeight: 600,
    };
    const columns: ColumnsType<{ time: string; count: number }> = [
        {
            title: 'Thời gian',
            dataIndex: 'time',
            key: 'time',
        },
        {
            title: 'Số hành khách',
            dataIndex: 'count',
            key: 'count',
        },
    ];


 useEffect(() => {
  const fetch = async () => {
    if (!vehicleId) return;
    setLoading(true);
    try {
        const res = await getPassengerCount(vehicleId);

        const currentCount =
            (res && (res.current_load ?? res.currentLoad ?? res.current ?? res.count)) ?? 0;
        const totalIn =
            (res && (res.details?.total_in ?? res.totalIn)) ?? 0;
        const totalOut =
            (res && (res.details?.total_out ?? res.totalOut)) ?? 0;

        setCurrent(currentCount);
        setTotalIn(totalIn);
        setTotalOut(totalOut);
    } catch (err) {
      message.error('Không thể tải dữ liệu hành khách');
    } finally {
      setLoading(false);
    }
  };

  fetch();
}, [vehicleId]);

const fetchHistory = async () => {
  if (!vehicleId) return;

  if (dayjs(endDate).isBefore(startDate)) {
    message.warning('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
    return;
  }

  try {
    setHistoryLoading(true);
    const res = await getPassengerHistory(
      vehicleId,
      startDate,
      endDate
    );
    setHistory(res?.data ?? res ?? []);
  } catch (err) {
    message.error('Không thể tải lịch sử hành khách');
  } finally {
    setHistoryLoading(false);
  }
};


  return (
    <Card
      title={`Hành khách của xe ${vehicleId}`}
      extra={<Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/vehicles')}>Quay lại</Button>}
      style={{ minHeight: 400 }}
    >
        <table
        style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginBottom: 16,
        }}
        >
        <tbody>
            <tr >
            <td style={labelStyle} width={200}>Số hành khách hiện tại:</td>
            <td style={valueStyle}>{current}</td>
            </tr>
            <tr height={20}>
            <td style={labelStyle}>Số hành khách đã lên xe:</td>
            <td style={valueStyle}>{totalIn}</td>
            </tr>
            <tr>
            <td style={labelStyle}>Số hành khách đã xuống xe:</td>
            <td style={valueStyle}>{totalOut}</td>
            </tr>
        </tbody>
        </table>


        <div style={{ marginTop: 24 }}>
        <strong>Lịch sử (theo ngày):</strong>

        <Space style={{ margin: '12px 0' }}>
            <DatePicker
            value={dayjs(startDate)}
            onChange={(d) => setStartDate(d ? d.format('YYYY-MM-DD') : '')}
            placeholder="Ngày bắt đầu"
            />
            <DatePicker
            value={dayjs(endDate)}
            onChange={(d) => setEndDate(d ? d.format('YYYY-MM-DD') : '')}
            placeholder="Ngày kết thúc"
            />
            <Button type="primary" onClick={fetchHistory}>
            Search
            </Button>
        </Space>

        <Table
            rowKey={(record, index) => index!}
            columns={columns}
            dataSource={history}
            loading={historyLoading}
            pagination={{ pageSize: 10 }}
            size="small"
        />
        </div>

    </Card>
  );
};

export default VehiclePassengers;
