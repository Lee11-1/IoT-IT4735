import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Button, message, DatePicker, Space } from 'antd';
import { ArrowLeftOutlined,LoginOutlined, LogoutOutlined, CarOutlined } from '@ant-design/icons';
import { getPassengerCount, getPassengerHistory } from '../services/passengers';
import dayjs from 'dayjs';
import DataTable from '../components/DataTable';
import { Tag } from "antd";
import { connectMQTT, openDoor, closeDoor,approve } from '../services/mqtt';
import { getUserInfo } from '../services/auth';

interface PassengerHistory {
  id: number;
  license_plate: string;
  card_uid: string;
  event_type: "check-in" | "check-out";
  timestamp: string;
}
const VehiclePassengers: React.FC = () => {
    const { id, iot_device_id } = useParams(); 
    const vehicleId = Number(id);
    const deviceId = iot_device_id; 
    const navigate = useNavigate();

    const [current, setCurrent] = useState<number>(0);
    const [totalIn, setTotalIn] = useState<number>(0);
    const [totalOut, setTotalOut] = useState<number>(0);
    const [history, setHistory] = useState<Array<{ time: string; count: number }>>([]);
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState<string>(() =>dayjs().format('YYYY-MM-DD'));
    const [endDate, setEndDate] = useState<string>(() =>dayjs().format('YYYY-MM-DD'));
    const [historyLoading, setHistoryLoading] = useState(false);
    const [openHover, setOpenHover] = React.useState(false);
    const [closeHover, setCloseHover] = React.useState(false);
    const [status, setStatus] = React.useState('maintenance')
    const columnsHistory = [
      {
        title: "STT",
        dataIndex: "id",
        key: "id",
        width: 70,
      },
      {
        title: "Biển số xe",
        dataIndex: "license_plate",
        key: "license_plate",
      },
      {
        title: "Mã thẻ",
        dataIndex: "card_uid",
        key: "card_uid",
      },
      {
        title: "Sự kiện",
        dataIndex: "event_type",
        key: "event_type",
        render: (value: string) =>
          value === "check-in" ? (
            <Tag color="green" icon={<LoginOutlined />}>
              Lên xe
            </Tag>
          ) : (
            <Tag color="red" icon={<LogoutOutlined />}>
              Xuống xe
            </Tag>
          ),
      },
      {
        title: "Thời gian",
        dataIndex: "timestamp",
        key: "timestamp",
        render: (value: string) =>
          dayjs(value).format("DD/MM/YYYY HH:mm:ss"),
      },
      {
        title: "Vị trí GPS",
        dataIndex: "gps_location",
        key: "gps_location",
        render: (gps: any) =>
          gps ? `${gps.lat}, ${gps.lng}` : "--",
      },
    ];

    const labelStyle = {
        padding: '5px 0',
        textAlign: 'left',
    };
    const valueStyle = {
        padding: '5px 0',
        textAlign: 'left',
        fontWeight: 600,
    };

    const userInfo = getUserInfo();
    const userRole = userInfo?.role || '';
  
    const canManage = userRole !== 'passenger'; 


 useEffect(() => {
  if (!vehicleId || !deviceId) return;

  const topicIn = `${deviceId}/rfid/in`;
  const topicOut = `${deviceId}/rfid/out`;

  fetchData(); 
  fetchHistory();
  const client = connectMQTT([topicIn, topicOut], (topic, card_uid) => {
    const isCheckIn = topic.endsWith('/in');
    
    if (isCheckIn) {
      setCurrent(prev => prev + 1);
      setTotalIn(prev => prev + 1);
      message.success(`Thẻ ${card_uid} LÊN xe`);
    } else {
      setCurrent(prev => (prev > 0 ? prev - 1 : 0));
      setTotalOut(prev => prev + 1);
      message.warning(`Thẻ ${card_uid} XUỐNG xe`);
    }

    const newLog: PassengerHistory = {
      id: Date.now(), 
      license_plate: `Xe ${vehicleId}`, 
      card_uid: card_uid,
      event_type: isCheckIn ? "check-in" : "check-out",
      timestamp: new Date().toISOString(),
    };

    setHistory(prev => [ newLog, ...prev ]);

  });

  return () => {
    if (client) {
      console.log("Cleanup MQTT connection for device:", deviceId);
      client.end();
    }
  };
}, [deviceId, vehicleId]);

  const fetchData = async () => {
    if (!vehicleId) return;
    setLoading(true);
    try {
        const res = await getPassengerCount(vehicleId);

        const currentCount =
            (res && (res.current_passengers ?? res.currentLoad ?? res.current ?? res.count)) ?? 0;
        const totalIn =
            (res && (res.detail?.total_check_in ?? res.totalIn)) ?? 0;
        const totalOut =
            (res && (res.detail?.total_check_out ?? res.totalOut)) ?? 0;
        const status = (res && res.status) ?? "maintenance"
        setStatus(status)
        setCurrent(currentCount);
        setTotalIn(totalIn);
        setTotalOut(totalOut);
    } catch (err) {
      message.error('Không thể tải dữ liệu hành khách');
    } finally {
      setLoading(false);
    }
  };
  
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
      setHistory(res);
    } catch (err) {
      message.error('Không thể tải lịch sử hành khách');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleOpenDoor = async () =>{
    if(!deviceId) {
      return
    }
    try {
      await openDoor(deviceId)
    } catch (error) {
      console.log(error)
    }
  }

  const handleCloseDoor = async () => {
    if(!deviceId) {
      return
    }
    try {
      await closeDoor(deviceId)
    } catch (error) {
      console.log(error)
    }
  }
  const handleApprove = async () => {
    if(!deviceId) {
      return
    }
    try {
      await approve(deviceId)
    } catch (error) {
      console.log(error)
    }
  }

  return (
    <Card
      title={`Hành khách của xe ${vehicleId} hôm nay:`}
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
           { canManage && (
            <td colSpan={2} style={{ textAlign: 'right' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                {status === "active" && (
                  <>  
                    <button
                      style={{
                        marginRight: 10,
                        padding: '6px 12px',
                        backgroundColor: openHover ? '#43a047' : '#4CAF50',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 4,
                        cursor: 'pointer',
                        transition: 'background-color 0.2s',
                      }}
                      onMouseEnter={() => setOpenHover(true)}
                      onMouseLeave={() => setOpenHover(false)}
                      onClick={() => handleOpenDoor()}
                    >
                      Open door
                    </button>

                    <button
                      style={{
                        padding: '6px 12px',
                        backgroundColor: closeHover ? '#e53935' : '#F44336',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 4,
                        cursor: 'pointer',
                        transition: 'background-color 0.2s',
                      }}
                      onMouseEnter={() => setCloseHover(true)}
                      onMouseLeave={() => setCloseHover(false)}
                      onClick={() => handleCloseDoor()}
                    >
                      Close door
                    </button>
                  </>)}
                {status != "active" && <button
                  style={{
                    padding: '6px 12px',
                    marginLeft: '10px',
                    backgroundColor: closeHover ? '#1826e9ff' : '#1743d4ff',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    cursor: 'pointer',
                    transition: 'background-color 0.2s',
                  }}
                  onMouseEnter={() => setCloseHover(true)}
                  onMouseLeave={() => setCloseHover(false)}
                  onClick={() => handleApprove()}
                >
                  Approve
                </button>}
              </div>
            </td>
           ) }
           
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

        <DataTable<PassengerHistory>
          title={
            <>
              <CarOutlined /> Lịch Sử Lên / Xuống Xe
            </>
          }
          columns={columnsHistory}
          dataSource={history}
          loading={loading}
          onReload={fetchHistory}
          searchPlaceholder="Mã thẻ..."
          searchFields={["license_plate", "card_uid", "event_type"]}
        />

        </div>

    </Card>
  );
};

export default VehiclePassengers;
