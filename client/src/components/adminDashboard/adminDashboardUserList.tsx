import { useState, useEffect } from "react";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import axiosInstance from "../../utils/baseUrl";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
// import PageLoader from "../../common/loader";
import { hasFlag } from "country-flag-icons";
import * as CountryFlags from "country-flag-icons/react/3x2";

type Order = {
  _id: string;
  userId: string;
  paypalOrderId: string;
  paymentMethod: string;
  packageType: string;
  packageDuration: string;
  amount: number;
  currency: string;
  status: string;
  completedAt: string | null;
  cancelledAt: string | null;
  paymentDate: string;
  createdAt: string;
  updatedAt: string;
  ipAddress: string;
  userAgent: string;
  customerName?: string;
  customerEmail?: string;
  customerAddress?: string;
  customerCity?: string;
  customerState?: string;
  customerCountry?: string;
  customerCountryCode?: string;
  customerPostalCode?: string;
  paypalDetails?: any;
};

const AdminDashboardOrders = () => {
  // const [isLoading, setIsLoading] = useState(true);
  const [orderList, setOrderList] = useState<Order[]>([]);
  const navigate = useNavigate();

  const extractCustomerInfo = (order: Order): Order => {
    const enhanced = { ...order };

    if (order.paypalDetails?.captureData) {
      const captureData = order.paypalDetails.captureData;

      if (captureData.payer?.name) {
        enhanced.customerName = `${captureData.payer.name.given_name} ${captureData.payer.name.surname}`;
      }

      if (captureData.payer?.email_address) {
        enhanced.customerEmail = captureData.payer.email_address;
      }

      if (captureData.payer?.address?.country_code) {
        enhanced.customerCountryCode = captureData.payer.address.country_code;
      }

      if (captureData.purchase_units?.[0]?.shipping) {
        const shipping = captureData.purchase_units[0].shipping;
        if (shipping.address) {
          enhanced.customerAddress = shipping.address.address_line_1;
          enhanced.customerCity = shipping.address.admin_area_2;
          enhanced.customerState = shipping.address.admin_area_1;
          enhanced.customerPostalCode = shipping.address.postal_code;

          if (!enhanced.customerCountryCode && shipping.address.country_code) {
            enhanced.customerCountryCode = shipping.address.country_code;
          }
        }
      }
    }

    return enhanced;
  };

  // Render country flag
  const renderCountryFlag = (countryCode: string) => {
    if (!countryCode)
      return <span style={{ fontSize: "12px", color: "#9CA3AF" }}>N/A</span>;

    const code = countryCode.toUpperCase();

    if (!hasFlag(code)) {
      return <span style={{ fontSize: "12px", color: "#9CA3AF" }}>N/A</span>;
    }

    try {
      const FlagComponent = (CountryFlags as any)[code];

      if (!FlagComponent) {
        return <span style={{ fontSize: "12px", color: "#9CA3AF" }}>N/A</span>;
      }

      return (
        <div
          style={{
            width: "20px",
            height: "14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          title={code}
        >
          <FlagComponent style={{ width: "100%", height: "100%" }} />
        </div>
      );
    } catch (error) {
      return <span style={{ fontSize: "12px", color: "#9CA3AF" }}>N/A</span>;
    }
  };

  // Fetch order list
  const fetchOrderList = async () => {
    try {
      // setIsLoading(true);
      const res = await axiosInstance.get(`/get-all-order-history`);
      const data = res.data.data;

      const enhancedData = data.map(extractCustomerInfo);
      const sortedData = enhancedData.sort((a: Order, b: Order) => {
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      });

      setOrderList(sortedData);
    } catch (error) {
      console.error("Failed to fetch order list", error);
    } finally {
      // setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderList();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "#22c55e";
      case "pending":
        return "#f59e0b";
      case "cancelled":
        return "#ef4444";
      default:
        return "#6b7280";
    }
  };

  const columns: GridColDef[] = [
    {
      field: "customerCountryCode",
      headerName: "Country",
      width: 70,
      renderCell: (params) => (
        <div style={{ paddingTop: "15px" }}>
          {renderCountryFlag(params.value)}
        </div>
      ),
    },
    {
      field: "customerName",
      headerName: "Customer",
      width: 140,
      renderCell: (params) => (
        <span style={{ fontSize: "12px" }}>{params.value || "N/A"}</span>
      ),
    },
    {
      field: "paypalOrderId",
      headerName: "Order ID",
      width: 150,
      renderCell: (params) => (
        <span style={{ fontFamily: "monospace", fontSize: "11px" }}>
          {params.value.substring(0, 15)}...
        </span>
      ),
    },
    {
      field: "packageType",
      headerName: "Package Time",
      width: 150,
      renderCell: (params) => (
        <span style={{ fontSize: "11px", textTransform: "capitalize" }}>
          {params.value.trim()}
        </span>
      ),
    },
    {
      field: "packageDuration",
      headerName: "Package Duration",
      width: 150,
      renderCell: (params) => (
        <span style={{ fontSize: "11px", textTransform: "capitalize" }}>
          {params.value.trim()}
        </span>
      ),
    },
    {
      field: "amount",
      headerName: "Amount",
      width: 90,
      renderCell: (params) => (
        <span style={{ fontWeight: "bold", fontSize: "12px" }}>
          ${params.value}
        </span>
      ),
    },
    {
      field: "status",
      headerName: "Status",
      width: 120,
      renderCell: (params) => (
        <span
          style={{
            backgroundColor: getStatusColor(params.value),
            color: "white",
            padding: "2px 6px",
            borderRadius: "3px",
            fontSize: "10px",
            textTransform: "capitalize",
          }}
        >
          {params.value}
        </span>
      ),
    },
    {
      field: "paymentDate",
      headerName: "Date",
      width: 100,
      renderCell: (params) => (
        <span style={{ fontSize: "11px" }}>
          {format(new Date(params.value), "MM/dd/yy")}
        </span>
      ),
    },
  ];

  return (
    <div className="admin-dashboard-orders-section">
      <div className="purchase-plan-header">
        <h2>Recent Purchase Plan</h2>{" "}
        <button
          onClick={() => navigate("/admin-orders")}
          className="see-more-btn"
        >
          View All <span>&gt;</span>
        </button>
      </div>

      <div style={{ height: "350px", width: "100%" }}>
        {/* <PageLoader isLoading={isLoading} /> */}
        <DataGrid
          rows={orderList.slice(0, 5)}
          columns={columns}
          getRowId={(row) => row._id}
          hideFooter={true}
          disableRowSelectionOnClick
          sx={{
            backgroundColor: "#343e5707",
            color: "#E2E8F0",
            border: "none",
            "& .MuiDataGrid-columnHeaders": {
              backgroundColor: "rgba(52, 62, 87, 0)",
              color: "#E2E8F0",
              borderBottom: "1px solid rgba(8, 9, 10, 0.2)",
            },
            "& .MuiDataGrid-columnHeaderTitle": {
              fontWeight: "bold",
              color: "#E2E8F0",
              fontSize: "12px",
            },
            "& .MuiDataGrid-row": {
              backgroundColor: "rgba(52, 62, 87, 0)",
              "&:hover": {
                backgroundColor: "rgba(52, 62, 87, 0.1)",
              },
            },
            "& .MuiDataGrid-cell": {
              color: "#E2E8F0",
              borderColor: "rgba(71, 85, 105, 0.33)",
            },
            "& .MuiDataGrid-cell:focus": {
              outline: "none",
            },
            "& .MuiDataGrid-footerContainer": {
              backgroundColor: "rgba(52, 62, 87, 0)",
              color: "#E2E8F0",
              borderTop: "1px solid rgba(71, 85, 105, 0.33)",
            },
            "& .MuiTablePagination-root, & .MuiSelect-select, & .MuiTablePagination-actions button":
              {
                color: "#E2E8F0",
              },
          }}
        />
      </div>
    </div>
  );
};

export default AdminDashboardOrders;
