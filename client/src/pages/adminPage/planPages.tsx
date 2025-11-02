import { useState, useEffect } from "react";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import ShortLink from "../../common/ShortLinkDashboard";
import { useNavigate, useLocation } from "react-router-dom";
import { TbEdit } from "react-icons/tb";
import { AiFillDelete } from "react-icons/ai";
import { FaSearch } from "react-icons/fa";
import axiosInstance from "../../utils/baseUrl";
import { format } from "date-fns";
import DeleteConfirmModel from "../../common/DeleteConfirmModal";


const PlanPages = () => {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedAnnouncementId, setSelectedAnnouncementId] = useState<
    string | null
  >(null);
  const location = useLocation();
  const navigate = useNavigate();

  const [searchKeyWord, setSearchKeyWord] = useState("");
  const [planList, setPlanList] = useState<any[]>([]);

  const fetchAndStorePlans = async () => {
    try {
      const res = await axiosInstance.get("/readPackageListAdmin");

      const { monthlyData, yearlyData, lifeTimeData } = res.data.data;

      const combinedPlans = [
        ...monthlyData.map((plan: any) => ({
          ...plan,
          packageDuration: "Monthly",
        })),
        ...yearlyData.map((plan: any) => ({
          ...plan,
          packageDuration: "Yearly",
        })),
        ...lifeTimeData.map((plan: any) => ({
          ...plan,
          packageDuration: "Lifetime",
        })),
      ];

      setPlanList(combinedPlans);
    } catch (error) {
      console.error("Fetch failed", error);
    }
  };

  useEffect(() => {
    if (location.state?.refresh) {
      fetchAndStorePlans();
    } else {
      const cached = sessionStorage.getItem("planList");
      if (cached) {
        setPlanList(JSON.parse(cached));
      } else {
        fetchAndStorePlans();
      }
    }
  }, [location.state]);
  const toggleVisibility = async (id: string, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    try {
      await axiosInstance.post("/showHidePackage", {
        id,
        active: newStatus,
      });
      fetchAndStorePlans();
    } catch (error) {
      console.error("Visibility toggle failed", error);
    }
  };

  const handleDeletePlan = (id: string) => {

    setSelectedAnnouncementId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedAnnouncementId) return;

    try {
      const res = await axiosInstance.delete(
        `/packageDelete/${selectedAnnouncementId}`
      );
      if (res.status === 200) {
        const updatedList = planList.filter(
          (plan) => plan._id !== selectedAnnouncementId
        );
        setPlanList(updatedList);
        sessionStorage.setItem("planList", JSON.stringify(updatedList));
      }
    } catch (error) {
      console.error("Delete failed", error);
    } finally {
      setShowDeleteModal(false);
      setSelectedAnnouncementId(null);
    }
  };

  const cancelDelete = () => {
    setShowDeleteModal(false);
    setSelectedAnnouncementId(null);
  };
  const columns: GridColDef[] = [
    { field: "title", headerName: "Plan Name", width: 200 },
    { field: "packageType", headerName: "Plan Type", width: 200 },
    { field: "packageDuration", headerName: "Plan Duration", width: 200 },
    {
      field: "priceAndCurrency",
      headerName: "Price",
      width: 180,
      renderCell: ({ row }) => (
        <div>
          {row.price && row.packageCurrency
            ? `${row.packageCurrency} ${row.price}`
            : "-"}
        </div>
      ),
    },
    {
      field: "createDate",
      headerName: "Create Date",
      width: 200,
      renderCell: (params) => (
        <span>{format(new Date(params.value), "MM/dd/yy")}</span>
      ),
    },
    {
      field: "active",
      headerName: "Status",
      width: 150,
      renderCell: (params) => (
        <span
          className={`table-active-status-badge ${
            params.row.active ? "active" : "disabled"
          }`}
        >
          {params.row.active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      field: "visibility",
      headerName: "Visibility",
      width: 150,
      renderCell: (params) => (
        <div
          className={`toggle-switch ${
            params.row.active ? "active" : "inactive"
          }`}
          onClick={() => toggleVisibility(params.row._id, params.row.active)}
          style={{ cursor: "pointer" }}
        >
          <div className="toggle-knob"></div>
        </div>
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 150,
      renderCell: (params) => (
        <div
          className="table-acton-button"
          style={{ display: "flex", gap: "10px", paddingTop: "10px" }}
        >
          <TbEdit
            size={20}
            style={{ cursor: "pointer" }}
            onClick={() =>
              navigate("/admin-create-plan", {
                state: {
                  editData: params.row,
                },
              })
            }
          />
          <AiFillDelete
            size={20}
            color="red"
            title="Delete"
            style={{ cursor: "pointer" }}
            onClick={() => handleDeletePlan(params.row._id)}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="main-content-common">
      <div className="global-link-limit-section">
        <div className="short-link-text">
          <ShortLink />
        </div>
        <div className="admin-dashboard-search-field-smart-ai">
          <div className="search-input-container">
            <FaSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search plan..."
              value={searchKeyWord}
              onChange={(e) => setSearchKeyWord(e.target.value)}
            />
          </div>
          <button onClick={() => navigate("/admin-create-plan")}>
            Create New Plan
          </button>
        </div>
      </div>
      <div className="admin-table-section-smart-ai">
        <div className="">
          <DataGrid
            rows={planList}
            columns={columns}
            getRowId={(row) => row._id}
            initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
            pageSizeOptions={[10]}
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
      <DeleteConfirmModel
        isOpen={showDeleteModal}
        title="Delete Blog?"
        message="Are you sure you want to remove this Blog permanently? This action cannot be undone."
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        confirmText="Yes, Delete"
        cancelText="Cancel"
      />
    </div>
  );
};

export default PlanPages;
