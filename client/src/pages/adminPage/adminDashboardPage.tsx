import { useEffect } from "react";
import PieChartData from "../../components/adminDashboard/PieChartCard";
import OrderAnalyticsData from "../../components/adminDashboard/orderAnalytics";
import TopAnalyticsData from "../../components/adminDashboard/AnalyticsCard";
import ContentGeneratedData from "../../components/adminDashboard/contentgenerateCard";
import YearlyData from "../../components/adminDashboard/YearlyUsageChart";
import UserListData from "../../components/adminDashboard/adminDashboardUserList";
import { fetchTrackingData } from "../../utils/fetchTrackingData";

const AdminDashboardPage = () => {
  useEffect(() => {
    fetchTrackingData();
  }, []);

  return (
    <>
      <div className="main-content-common pt-3">
        <TopAnalyticsData />
        <div className="row pt-5 ">
          <div className="col-12 col-md-12 col-lg-12 col-xl-4 col-xxl-4">
            <YearlyData />
          </div>
          <div className="col-12 col-md-12 col-lg-12 col-xl-8 col-xxl-8">
            <OrderAnalyticsData />
          </div>
        </div>
        <div className="pt-5 ">
          <ContentGeneratedData />
        </div>

        <div className="row pt-5 ">
          <div className="col-12 col-md-12 col-lg-12 col-xl-4 col-xxl-4">
            <PieChartData />
          </div>
          <div className="col-12 col-md-12 col-lg-12 col-xl-8 col-xxl-8">
            <UserListData />
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminDashboardPage;
