import { useState, useEffect } from "react";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import ShortLink from "../../../common/ShortLinkDashboard";
import { useNavigate, useLocation } from "react-router-dom";
import { TbEdit } from "react-icons/tb";
import { AiFillDelete } from "react-icons/ai";
import { FaSearch } from "react-icons/fa";
import axiosInstance from "../../../utils/baseUrl";
import { format } from "date-fns";
import PageLoader from "../../../common/loader";

type TemplateType = {
  _id: string;
  templateIcon: string;
  templateName: string;
  title: string;
  category: string;
  packageType: string;
  promptDescription: string;
  brandIcon: string;
  active: string;
  createDate: Date;
};

const CustomTemplatePage = () => {
  const [isLoading, setIsLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const [searchKeyword, setSearchKeyword] = useState("");
  const [chatAssistantList, setChatAssistantList] = useState<TemplateType[]>(
    []
  );
  const [filteredList, setFilteredList] = useState<TemplateType[]>([]);

  useEffect(() => {
    const fetchChatAssistantList = async () => {
      try {
        const res = await axiosInstance.get("/templateListAdmin");
        const chatAssistants = res.data.data;

        sessionStorage.setItem(
          "templateAdminList",
          JSON.stringify(chatAssistants)
        );

        setChatAssistantList(chatAssistants);
        setFilteredList(chatAssistants);
      } catch (error) {
        console.error("Fetch failed", error);
      } finally {
        setIsLoading(false);
      }
    };

    const storedData = sessionStorage.getItem("templateAdminList");

    if (location.state?.refresh) {
      fetchChatAssistantList();
      window.history.replaceState({}, document.title);
    } else if (storedData) {
      const parsedData = JSON.parse(storedData);
      setChatAssistantList(parsedData);
      setFilteredList(parsedData);
      setIsLoading(false);
    } else {
      fetchChatAssistantList();
    }
  }, [location.state]);

  useEffect(() => {
    if (searchKeyword.trim() === "") {
      setFilteredList(chatAssistantList);
      return;
    }

    const lowercasedSearch = searchKeyword.toLowerCase();
    const filtered = chatAssistantList.filter(
      (assistant) =>
        assistant.templateName?.toLowerCase().includes(lowercasedSearch) ||
        assistant.category?.toLowerCase().includes(lowercasedSearch) ||
        assistant.promptDescription?.toLowerCase().includes(lowercasedSearch) ||
        assistant.packageType?.toLowerCase().includes(lowercasedSearch)
    );

    setFilteredList(filtered);
  }, [searchKeyword, chatAssistantList]);

  const toggleVisibility = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "true" ? "false" : "true";

    try {
      await axiosInstance.post("/showHideTemplate", {
        id,
        bullionData: newStatus,
      });

      const res = await axiosInstance.get("/templateListAdmin");
      const updatedAssistants = res.data.data;
      sessionStorage.setItem(
        "templateAdminList",
        JSON.stringify(updatedAssistants)
      );
      setChatAssistantList(updatedAssistants);
      setFilteredList(
        searchKeyword.trim() === ""
          ? updatedAssistants
          : updatedAssistants.filter(
              (assistant: {
                assistantName: string;
                category: string;
                promptDescription: string;
                packageType: string;
              }) =>
                assistant.assistantName
                  ?.toLowerCase()
                  .includes(searchKeyword.toLowerCase()) ||
                assistant.category
                  ?.toLowerCase()
                  .includes(searchKeyword.toLowerCase()) ||
                assistant.promptDescription
                  ?.toLowerCase()
                  .includes(searchKeyword.toLowerCase()) ||
                assistant.packageType
                  ?.toLowerCase()
                  .includes(searchKeyword.toLowerCase())
            )
      );
    } catch (error) {
      console.error("Visibility toggle failed", error);
    }
  };

  const handleDeleteAssistant = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this chat assistant?"))
      return;

    try {
      const res = await axiosInstance.post(`/deleteTemplate/${id}`);
      if (res.data.status === "success") {
        const updatedList = chatAssistantList.filter(
          (assistant) => assistant._id !== id
        );
        setChatAssistantList(updatedList);
        sessionStorage.setItem(
          "chatAssistantList",
          JSON.stringify(updatedList)
        );
        setFilteredList(
          searchKeyword.trim() === ""
            ? updatedList
            : updatedList.filter(
                (assistant) =>
                  assistant.templateName
                    ?.toLowerCase()
                    .includes(searchKeyword.toLowerCase()) ||
                  assistant.category
                    ?.toLowerCase()
                    .includes(searchKeyword.toLowerCase()) ||
                  assistant.promptDescription
                    ?.toLowerCase()
                    .includes(searchKeyword.toLowerCase()) ||
                  assistant.packageType
                    ?.toLowerCase()
                    .includes(searchKeyword.toLowerCase())
              )
        );
      }
    } catch (error) {
      console.error("Delete failed", error);
    }
  };

  const columns: GridColDef[] = [
    { field: "templateIcon", headerName: "Icon", width: 150 },
    { field: "templateName", headerName: "Assistant Name", width: 200 },
    { field: "category", headerName: "Category", width: 120 },
    { field: "packageType", headerName: "Package Type", width: 120 },
    {
      field: "promptDescription",
      headerName: "Prompt Details",
      width: 450,
      renderCell: (params) => (
        <div
          style={{
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {params.value && params.value.length > 120
            ? `${params.value.slice(0, 120)}...`
            : params.value}
        </div>
      ),
    },
    {
      field: "createDate",
      headerName: "Create Date",
      width: 100,
      renderCell: (params) => {
        if (!params.value) return <span>-</span>;
        const formattedDate = format(new Date(params.value), "MM/dd/yy");
        return <span>{formattedDate}</span>;
      },
    },
    {
      field: "active",
      headerName: "Status",
      width: 100,
      sortable: false,
      filterable: false,
      align: "center",
      headerAlign: "center",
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
      sortable: false,
      filterable: false,
      align: "center",
      headerAlign: "center",
      renderCell: (params) => (
        <div
          className={`toggle-switch ${
            params.row.active === "true" ? "active" : "inactive"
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
      width: 100,
      sortable: false,
      filterable: false,
      align: "center",
      headerAlign: "center",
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
              navigate("/create-template", {
                state: params.row,
              })
            }
          />
          <AiFillDelete
            size={20}
            color="red"
            title="Delete"
            style={{ cursor: "pointer" }}
            onClick={() => handleDeleteAssistant(params.row._id)}
          />
        </div>
      ),
    },
  ];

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
                placeholder="Search chat assistants..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
              />
            </div>
            <button onClick={() => navigate("/create-template")}>
              Create New Template
            </button>
          </div>
        </div>
        <div className="admin-table-section-smart-ai">
          <PageLoader isLoading={isLoading} />
          <div className=" ">
            <DataGrid
              rows={filteredList}
              columns={columns}
              getRowId={(row) => row._id}
              initialState={{
                pagination: {
                  paginationModel: {
                    pageSize: 10,
                  },
                },
              }}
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
      </div>
    </div>
  );
};

export default CustomTemplatePage;
