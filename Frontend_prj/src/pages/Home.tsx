import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Select, DatePicker, Statistic, message, Spin, Typography,Space } from 'antd';
import { UserAddOutlined, UserDeleteOutlined, DashboardOutlined, CarOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { connectMQTT} from '../services/mqtt';

// APIs
import { getAllBuses } from '../services/bus'; // Import hàm lấy danh sách xe
import { getPassengerHistory } from '../services/passengers';

const { RangePicker } = DatePicker;
const { Title } = Typography;

const Home: React.FC = () => {
  const [buses, setBuses] = useState<any[]>([]);
  const [selectedBusId, setSelectedBusId] = useState<number | null>(null);

  const [selectedBus, setSelectedBus] = useState<any>(null);
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().subtract(7, 'day'), // Mặc định lấy 7 ngày qua
    dayjs()
  ]);
  
  const [chartData, setChartData] = useState<any[]>([]);
  const [summary, setSummary] = useState({ totalIn: 0, totalOut: 0 });
  const [loading, setLoading] = useState(false);

  // 1. Load danh sách xe Bus để user chọn
  useEffect(() => {
    const fetchBuses = async () => {
      try {
        const res = await getAllBuses();
        const busList = res.buses || [];
        setBuses(busList);
        
        // Tự động chọn xe đầu tiên nếu có
        if (busList.length > 0) {
          setSelectedBusId(busList[0].id);
          setSelectedBus(busList[0]);
        }
      } catch (error) {
        message.error('Không thể tải danh sách xe');
      }
    };
    fetchBuses();
  }, []);
  useEffect(() => {
    if (!selectedBus) return;

    const vehicleId = selectedBus.iot_device_id;
    const topicIn = `${vehicleId}/rfid/in`;
    const topicOut = `${vehicleId}/rfid/out`;

    const client = connectMQTT([topicIn, topicOut], (topic, card_uid) => {
      const isCheckIn = topic.endsWith('/in');
      const todayKey = dayjs().format('DD/MM');

      // 1️⃣ Update SUMMARY realtime
      setSummary(prev => ({
        totalIn: prev.totalIn + (isCheckIn ? 1 : 0),
        totalOut: prev.totalOut + (!isCheckIn ? 1 : 0),
      }));

      setChartData(prev =>
          prev.map(item => {
            if (item.date !== todayKey) return item;

            return {
              ...item,
              boarding: isCheckIn ? item.boarding + 1 : item.boarding,
              alighting: !isCheckIn ? item.alighting + 1 : item.alighting,
            };
          })
        );


      message.success(
        `Thẻ ${card_uid} ${isCheckIn ? 'LÊN' : 'XUỐNG'} xe`
      );
    });

    return () => {
      console.log('Cleanup MQTT for', vehicleId);
      client?.end();
    };
  }, [selectedBus]);
  // 2. Load dữ liệu hành khách khi Xe hoặc Ngày thay đổi
  useEffect(() => {
    const fetchData = async () => {
      if (!selectedBusId || !dateRange) return;

      setLoading(true);
      try {
        const startDateStr = dateRange[0].format('YYYY-MM-DD');
        const endDateStr = dateRange[1].format('YYYY-MM-DD');

        // Gọi API lấy lịch sử
        // API trả về mảng logs: [{ event_type: 'boarding', timestamp: '...', count: 1 }, ...]
        const res = await getPassengerHistory(selectedBusId, startDateStr, endDateStr);
        const logs = res || res.data || res.logs || []; // Tùy cấu trúc trả về của Backend
        processDataForChart(logs, dateRange[0], dateRange[1]);

      } catch (error) {
        console.error(error);
        message.error('Lỗi tải dữ liệu hành khách');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedBusId, dateRange]);

  // 3. Hàm xử lý dữ liệu thô thành dữ liệu cho Biểu đồ
  const processDataForChart = (logs: any[], start: dayjs.Dayjs, end: dayjs.Dayjs) => {
    const dataMap: Record<string, { date: string, boarding: number, alighting: number }> = {};
    let totalIn = 0;
    let totalOut = 0;

    // Khởi tạo khung dữ liệu cho tất cả các ngày trong khoảng chọn (để biểu đồ không bị đứt quãng)
    let curr = start;
    while (curr.isBefore(end) || curr.isSame(end, 'day')) {
      const dateKey = curr.format('DD/MM');
      dataMap[dateKey] = { date: dateKey, boarding: 0, alighting: 0 };
      curr = curr.add(1, 'day');
    }

    logs.forEach((log: any) => {
      const dateKey = dayjs(log.timestamp).format('DD/MM');
      if (dataMap[dateKey]) {
        if (log.event_type === 'check-out') {
          dataMap[dateKey].boarding += (log.count || 1);
          totalIn += (log.count || 1);
        } else if (log.event_type === 'check-in') {
          dataMap[dateKey].alighting += (log.count || 1);
          totalOut += (log.count || 1);
        }
      }
    });

    setChartData(Object.values(dataMap));
    setSummary({ totalIn, totalOut });
  };

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}><DashboardOutlined /> Thống Kê Hành Khách</Title>
          <span style={{ color: '#888' }}>Giám sát lưu lượng hành khách ra vào theo thời gian thực</span>
        </div>

        {/* Bộ lọc */}
        <Space>
          <Select 
            style={{ width: 200 }} 
            placeholder="Chọn xe bus"
            value={selectedBusId}
            onChange={(value) => {
              setSelectedBusId(value);
              const bus = buses.find(b => b.id === value);
              setSelectedBus(bus);
            }}
            loading={buses.length === 0}
          >
            {buses.map(b => (
              <Select.Option key={b.id} value={b.id}>
                <CarOutlined /> {b.license_plate}
              </Select.Option>
            ))}
          </Select>

          <RangePicker 
            value={dateRange}
            onChange={(dates) => dates && setDateRange([dates[0]!, dates[1]!])}
            format="DD/MM/YYYY"
            allowClear={false}
          />
        </Space>
      </div>

      <Spin spinning={loading} tip="Đang tải dữ liệu...">
        {/* Thẻ Thống Kê Tổng Quan */}
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col span={12}>
            <Card bordered={false} style={{ background: '#f6ffed', borderColor: '#b7eb8f', border: '1px solid' }}>
              <Statistic
                title="Tổng khách LÊN xe"
                value={summary.totalIn}
                valueStyle={{ color: '#3f8600' }}
                prefix={<UserAddOutlined />}
                suffix="lượt"
              />
            </Card>
          </Col>
          <Col span={12}>
            <Card bordered={false} style={{ background: '#fff1f0', borderColor: '#ffa39e', border: '1px solid' }}>
              <Statistic
                title="Tổng khách XUỐNG xe"
                value={summary.totalOut}
                valueStyle={{ color: '#cf1322' }}
                prefix={<UserDeleteOutlined />}
                suffix="lượt"
              />
            </Card>
          </Col>
        </Row>

        {/* Biểu đồ */}
        <Card title="Biểu đồ lưu lượng theo ngày" style={{ width: '100%' }}>
          <div style={{ height: 400, width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" />
                <YAxis allowDecimals={false} />
                <Tooltip 
                  formatter={(value: number) => [`${value} lượt`, '']}
                  labelStyle={{ color: '#333' }}
                />
                <Legend />
                <Bar name="Khách Lên" dataKey="boarding" fill="#52c41a" radius={[4, 4, 0, 0]} barSize={40} />
                <Bar name="Khách Xuống" dataKey="alighting" fill="#ff4d4f" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </Spin>
    </div>
  );
};

export default Home;