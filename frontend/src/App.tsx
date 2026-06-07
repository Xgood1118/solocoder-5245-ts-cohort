import React, { useState } from 'react';
import { Layout, Menu, Typography } from 'antd';
import {
  BarChartOutlined,
  LineChartOutlined,
  AppstoreOutlined,
  UserOutlined,
} from '@ant-design/icons';
import ClassComparisonPage from './pages/ClassComparisonPage';
import ClassTrendPage from './pages/ClassTrendPage';
import DimensionAnalysisPage from './pages/DimensionAnalysisPage';
import TeacherComparisonPage from './pages/TeacherComparisonPage';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

const App: React.FC = () => {
  const [activeKey, setActiveKey] = useState('class-comparison');

  const menuItems = [
    {
      key: 'class-comparison',
      icon: <BarChartOutlined />,
      label: '班级对比',
    },
    {
      key: 'teacher-comparison',
      icon: <UserOutlined />,
      label: '教师对比',
    },
    {
      key: 'class-trend',
      icon: <LineChartOutlined />,
      label: '班级趋势',
    },
    {
      key: 'dimension',
      icon: <AppstoreOutlined />,
      label: '维度分析',
    },
  ];

  const renderContent = () => {
    switch (activeKey) {
      case 'class-comparison':
        return <ClassComparisonPage />;
      case 'teacher-comparison':
        return <TeacherComparisonPage />;
      case 'class-trend':
        return <ClassTrendPage />;
      case 'dimension':
        return <DimensionAnalysisPage />;
      default:
        return <ClassComparisonPage />;
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          background: '#fff',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          boxShadow: '0 1px 4px rgba(0,21,41,0.08)',
          zIndex: 10,
        }}
      >
        <Title level={4} style={{ margin: 0, color: '#1f2937' }}>
          📊 多班级成绩对比分析工具
        </Title>
      </Header>
      <Layout>
        <Sider
          width={200}
          style={{ background: '#fff', borderRight: '1px solid #f0f0f0' }}
        >
          <Menu
            mode="inline"
            selectedKeys={[activeKey]}
            onClick={({ key }) => setActiveKey(key as string)}
            style={{ borderRight: 0, height: '100%', paddingTop: 16 }}
            items={menuItems}
          />
        </Sider>
        <Content style={{ background: '#f0f2f5', minHeight: 'calc(100vh - 64px)' }}>
          {renderContent()}
        </Content>
      </Layout>
    </Layout>
  );
};

export default App;
