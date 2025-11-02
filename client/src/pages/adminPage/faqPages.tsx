import { useState, useEffect } from "react";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import ShortLink from "../../common/ShortLinkDashboard";
import { useNavigate, useLocation } from "react-router-dom";
import { TbEdit } from "react-icons/tb";
import { AiFillDelete } from "react-icons/ai";
import axiosInstance from "../../utils/baseUrl";
import { FaSearch } from "react-icons/fa";
import DeleteConfirmModel from "../../common/DeleteConfirmModal";
import PageLoader from "../../common/loader";


type Faq = {
  _id: string;
  faqQuestion?: string;
  faqAnswer?: string;
  active: string;
};

const FaqPages = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedAnnouncementId, setSelectedAnnouncementId] = useState<
    string | null
  >(null);
  const location = useLocation();
  const navigate = useNavigate();

  const [searchKeyWord, setSearchKeyWord] = useState("");
  const [faqList, setFaqList] = useState<Faq[]>([]);
  useEffect(() => {
    const fetchFaqList = async () => {
      setIsLoading(true);
      try {
        const res = await axiosInstance.get("/getFaqDataAdmin");
        const faqs = res.data.data.map((faq: Faq) => ({
          ...faq,
          faqQuestion: faq.faqQuestion || "",
          faqAnswer: faq.faqAnswer || "",
        }));
        sessionStorage.setItem("faqListAdmin", JSON.stringify(faqs));
        setFaqList(faqs);
      } catch (error) {
        console.error("Fetch failed", error);
      } finally {
        setIsLoading(false);
      }
    };

    const storedData = sessionStorage.getItem("faqListAdmin");

    if (location.state?.refresh) {
      fetchFaqList();
      window.history.replaceState({}, document.title);
    } else if (storedData) {
      setFaqList(JSON.parse(storedData));
      setIsLoading(false);
    } else {
      fetchFaqList();
    }
  }, [location.state]);

  const toggleVisibility = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "true" ? "false" : "true";
    try {
      await axiosInstance.post("/showHideFaq", { id, bullionData: newStatus });
      const res = await axiosInstance.get("/getFaqDataAdmin");
      const updatedFaqs = res.data.data;
      sessionStorage.setItem("faqListAdmin", JSON.stringify(updatedFaqs));
      setFaqList(updatedFaqs);
    } catch (error) {
      console.error("Toggle visibility failed", error);
    }
  };

  const handleDeleteFaq = (id: string) => {

    setSelectedAnnouncementId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedAnnouncementId) return;

    try {
      const res = await axiosInstance.delete(
        `/deleteFaqData/${selectedAnnouncementId}`
      );
      if (res.status === 200) {
        const updatedList = faqList.filter(
          (faq) => faq._id !== selectedAnnouncementId
        );
        setFaqList(updatedList);
        sessionStorage.setItem("faqListAdmin", JSON.stringify(updatedList));
      }
    } catch (error) {
      console.error("Delete failed", error);
    } finally {
      setShowDeleteModal(false);
      setSelectedAnnouncementId(null);
    }
  };

  // Cancel delete action
  const cancelDelete = () => {
    setShowDeleteModal(false);
    setSelectedAnnouncementId(null);
  };

  const columns: GridColDef[] = [
    { field: "faqQuestion", headerName: "Question", width: 400 },
    { field: "faqAnswer", headerName: "Answer", width: 700 },
    {
      field: "active",
      headerName: "Status",
      width: 150,
      renderCell: (params) => (
        <span
          className={`table-active-status-badge ${
            params.row.active === "true" ? "active" : "disabled"
          }`}
        >
          {params.row.active === "true" ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      field: "visibility",
      headerName: "Visibility",
      width: 100,
      renderCell: (params) => (
        <div
          className={`toggle-switch ${
            params.row.active === "true" ? "active" : "inactive"
          }`}
          onClick={() => toggleVisibility(params.row._id, params.row.active)}
          style={{ cursor: "pointer" }}
        >
          <div className="toggle-knob" />
        </div>
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 100,
      renderCell: (params) => (
        <div
          className="table-acton-button"
          style={{
            display: "flex",
            gap: "10px",
            justifyContent: "center",
            width: "100%",
            paddingTop: "10px",
          }}
        >
          <TbEdit
            size={20}
            style={{ cursor: "pointer" }}
            onClick={() =>
              navigate("/admin-create-faq", {
                state: {
                  id: params.row._id,
                  faqQuestion: params.row.faqQuestion,
                  faqAnswer: params.row.faqAnswer,
                },
              })
            }
          />
          <AiFillDelete
            size={20}
            color="red"
            title="Delete"
            style={{ cursor: "pointer" }}
            onClick={() => handleDeleteFaq(params.row._id)}
          />
        </div>
      ),
    },
  ];

  const filteredFaqs = faqList.filter((faq) =>
    (faq.faqQuestion || "").toLowerCase().includes(searchKeyWord.toLowerCase())
  );

  return (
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
                placeholder="Search faq..."
                value={searchKeyWord}
                onChange={(e) => setSearchKeyWord(e.target.value)}
              />
            </div>
            <button onClick={() => navigate("/admin-create-faq")}>
              Create New
            </button>
          </div>
        </div>
        <div className="admin-table-section-smart-ai">
          <PageLoader isLoading={isLoading} />
          <div className=" ">
            <DataGrid
              rows={filteredFaqs}
              columns={columns}
              getRowId={(row) => row._id}
              pageSizeOptions={[10]}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: 10 },
                },
              }}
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

export default FaqPages;
