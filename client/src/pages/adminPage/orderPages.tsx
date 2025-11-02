import { useState, useEffect } from "react";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import ShortLink from "../../common/ShortLinkDashboard";
import { AiFillDelete } from "react-icons/ai";
import axiosInstance from "../../utils/baseUrl";
import { format } from "date-fns";
import { FaSearch } from "react-icons/fa";
import DeleteConfirmModel from "../../common/DeleteConfirmModal";
import PageLoader from "../../common/loader";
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

const OrderPages = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [searchKeyWord, setSearchKeyWord] = useState("");
  const [orderList, setOrderList] = useState<Order[]>([]);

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
            width: "24px",
            height: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
          title={code}
        >
          <FlagComponent style={{ width: "100%", height: "100%" }} />
        </div>
      );
    } catch (error) {
      console.error(`Flag not found for country code: ${code}`, error);
      return <span style={{ fontSize: "12px", color: "#9CA3AF" }}>N/A</span>;
    }
  };

  // Fetch order list
  const fetchOrderList = async () => {
    try {
      setIsLoading(true);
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
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderList();
  }, []);

  useEffect(() => {
    if (searchKeyWord.trim()) {
      const delayDebounce = setTimeout(() => {
        fetchOrderList();
      }, 500);
      return () => clearTimeout(delayDebounce);
    }
  }, [searchKeyWord]);

  const handleDeleteOrder = (id: string) => {
    setSelectedOrderId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedOrderId) return;

    try {
      const res = await axiosInstance.delete(`/deleteOrder/${selectedOrderId}`);
      if (res.status === 200) {
        const updatedList = orderList.filter(
          (item) => item._id !== selectedOrderId
        );
        setOrderList(updatedList);
      }
    } catch (error) {
      console.error("Delete failed", error);
    } finally {
      setShowDeleteModal(false);
      setSelectedOrderId(null);
    }
  };

  const cancelDelete = () => {
    setShowDeleteModal(false);
    setSelectedOrderId(null);
  };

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
      width: 80,
      renderCell: (params) => (
        <div style={{ paddingTop: "15px" }}>
          {renderCountryFlag(params.value)}
        </div>
      ),
    },

    {
      field: "customerName",
      headerName: "Customer Name",
      width: 150,
      renderCell: (params) => (
        <span style={{ fontSize: "12px" }}>{params.value || "N/A"}</span>
      ),
    },
    {
      field: "paypalOrderId",
      headerName: "Order ID",
      width: 150,
      renderCell: (params) => (
        <span style={{ fontFamily: "monospace", fontSize: "12px" }}>
          {params.value}
        </span>
      ),
    },

    {
      field: "customerEmail",
      headerName: "Email",
      width: 200,
      renderCell: (params) => (
        <span style={{ fontSize: "12px" }}>{params.value || "N/A"}</span>
      ),
    },

    {
      field: "customerAddress",
      headerName: "Address",
      width: 180,
      renderCell: (params) => (
        <span style={{ fontSize: "12px" }}>{params.value || "N/A"}</span>
      ),
    },
    {
      field: "packageDuration",
      headerName: "Package Time",
      width: 100,
      renderCell: (params) => (
        <span style={{ fontSize: "12px" }}>{params.value || "N/A"}</span>
      ),
    },
    {
      field: "packageType",
      headerName: "Package",
      width: 100,
      renderCell: (params) => (
        <span style={{ textTransform: "capitalize" }}>
          {params.value.trim()}
        </span>
      ),
    },
    {
      field: "paymentMethod",
      headerName: "Method",
      width: 90,
      renderCell: (params) => (
        <span
          style={{
            backgroundColor: "#1f2937",
            padding: "4px 8px",
            borderRadius: "4px",
            fontSize: "12px",
          }}
        >
          {params.value}
        </span>
      ),
    },
    {
      field: "amount",
      headerName: "Amount",
      width: 100,
      renderCell: (params) => (
        <span style={{ fontWeight: "bold" }}>
          ${params.value} {params.row.currency}
        </span>
      ),
    },
    {
      field: "status",
      headerName: "Status",
      width: 100,
      renderCell: (params) => (
        <span
          style={{
            backgroundColor: getStatusColor(params.value),
            color: "white",
            padding: "4px 8px",
            borderRadius: "4px",
            fontSize: "12px",
            textTransform: "capitalize",
          }}
        >
          {params.value}
        </span>
      ),
    },
    {
      field: "paymentDate",
      headerName: "Payment Date",
      width: 130,
      renderCell: (params) => (
        <span style={{ fontSize: "12px" }}>
          {format(new Date(params.value), "MM/dd/yy hh:mm a")}
        </span>
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 80,
      renderCell: (params) => (
        <div className="table-acton-button">
          <AiFillDelete
            size={20}
            color="red"
            title="Delete Order"
            style={{ cursor: "pointer" }}
            onClick={() => handleDeleteOrder(params.row._id)}
          />
        </div>
      ),
    },
  ];

  // Filter orders
  const filteredOrders = orderList.filter((order) => {
    const searchTerm = searchKeyWord.toLowerCase();
    return (
      order.paypalOrderId.toLowerCase().includes(searchTerm) ||
      order.userId.toLowerCase().includes(searchTerm) ||
      order.packageType.toLowerCase().includes(searchTerm) ||
      order.paymentMethod.toLowerCase().includes(searchTerm) ||
      order.status.toLowerCase().includes(searchTerm) ||
      order.amount.toString().includes(searchTerm) ||
      (order.customerName &&
        order.customerName.toLowerCase().includes(searchTerm)) ||
      (order.customerEmail &&
        order.customerEmail.toLowerCase().includes(searchTerm)) ||
      (order.customerCity &&
        order.customerCity.toLowerCase().includes(searchTerm)) ||
      (order.customerPostalCode &&
        order.customerPostalCode.toLowerCase().includes(searchTerm)) ||
      (order.customerAddress &&
        order.customerAddress.toLowerCase().includes(searchTerm))
    );
  });

  return (
    <>
      <div className="main-content-common">
        <div className="container-flute">
          <div className="global-link-limit-section">
            <div className="short-link-text">
              <ShortLink />
            </div>
            <div className="admin-dashboard-search-field-smart-ai">
              <div className="search-input-container">
                <FaSearch className="search-icon" />
                <input
                  type="text"
                  placeholder="Search orders..."
                  value={searchKeyWord}
                  onChange={(e) => setSearchKeyWord(e.target.value)}
                />
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <button
                  onClick={fetchOrderList}
                  disabled={isLoading}
                  style={{
                    backgroundColor: "#22c55e",
                    color: "white",
                    border: "none",
                    padding: "10px 16px",
                    borderRadius: "4px",
                    cursor: isLoading ? "not-allowed" : "pointer",
                    fontSize: "14px",
                  }}
                >
                  {isLoading ? "Loading..." : "🔄 Refresh Orders"}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "16px",
            marginBottom: "20px",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(52, 62, 87, 0.3)",
              padding: "12px 16px",
              borderRadius: "8px",
              border: "1px solid rgba(71, 85, 105, 0.33)",
            }}
          >
            <div style={{ color: "#E2E8F0", fontSize: "14px" }}>
              Total Orders
            </div>
            <div
              style={{ color: "#E2E8F0", fontSize: "20px", fontWeight: "bold" }}
            >
              {filteredOrders.length}
            </div>
          </div>
          <div
            style={{
              backgroundColor: "rgba(52, 62, 87, 0.3)",
              padding: "12px 16px",
              borderRadius: "8px",
              border: "1px solid rgba(71, 85, 105, 0.33)",
            }}
          >
            <div style={{ color: "#E2E8F0", fontSize: "14px" }}>
              Pending Orders
            </div>
            <div
              style={{ color: "#f59e0b", fontSize: "20px", fontWeight: "bold" }}
            >
              {
                filteredOrders.filter((order) => order.status === "pending")
                  .length
              }
            </div>
          </div>
          <div
            style={{
              backgroundColor: "rgba(52, 62, 87, 0.3)",
              padding: "12px 16px",
              borderRadius: "8px",
              border: "1px solid rgba(71, 85, 105, 0.33)",
            }}
          >
            <div style={{ color: "#E2E8F0", fontSize: "14px" }}>
              Total Revenue
            </div>
            <div
              style={{ color: "#22c55e", fontSize: "20px", fontWeight: "bold" }}
            >
              $
              {filteredOrders
                .reduce((sum, order) => sum + order.amount, 0)
                .toFixed(2)}
            </div>
          </div>
          <div
            style={{
              backgroundColor: "rgba(52, 62, 87, 0.3)",
              padding: "12px 16px",
              borderRadius: "8px",
              border: "1px solid rgba(71, 85, 105, 0.33)",
            }}
          >
            <div style={{ color: "#E2E8F0", fontSize: "14px" }}>
              Unique Customers
            </div>
            <div
              style={{ color: "#3b82f6", fontSize: "20px", fontWeight: "bold" }}
            >
              {
                new Set(
                  filteredOrders
                    .map((order) => order.customerEmail)
                    .filter(Boolean)
                ).size
              }
            </div>
          </div>
        </div>

        <div className="admin-table-section-smart-ai">
          <PageLoader isLoading={isLoading} />
          <div className="">
            <DataGrid
              rows={filteredOrders}
              columns={columns}
              getRowId={(row) => row._id}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: 10 },
                },
              }}
              pageSizeOptions={[10, 25, 50]}
              checkboxSelection
              disableRowSelectionOnClick
              sx={{
                backgroundColor: "#343e5733",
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
                "& .MuiCheckbox-root svg": {
                  fill: "#E2E8F0",
                },
                "& .MuiDataGrid-virtualScroller::-webkit-scrollbar": {
                  width: "8px",
                },
                "& .MuiDataGrid-virtualScroller::-webkit-scrollbar-thumb": {
                  backgroundColor: "#343E5733",
                  borderRadius: "4px",
                },
              }}
            />
          </div>
        </div>
      </div>
      <DeleteConfirmModel
        isOpen={showDeleteModal}
        title="Delete Order?"
        message="Are you sure you want to remove this order permanently? This action cannot be undone."
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        confirmText="Yes, Delete"
        cancelText="Cancel"
      />
    </>
  );
};

export default OrderPages;
