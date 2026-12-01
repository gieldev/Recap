import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";

function Reviewers() {
  const [reviewers, setReviewers] = useState([]);
  const [visible, setVisible] = useState(null);
  const popupRef = useRef(null);
  const [display, setDisplay] = useState("list");
  const [search, setSearch] = useState("");
  const filteredReviewers = reviewers.filter((reviewer) =>
    reviewer.topic.toLowerCase().includes(search.toLowerCase()),
  );

  const screenWidth = window.innerWidth;

  // Handle popup events when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        setVisible(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Fetch reviewers
  const fetchUserData = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}data/user/reviewers`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response) {
        console.log("Failed to find reviewers");
      }

      const reviewers = await response.json();
      setReviewers(reviewers.reviewers);

      console.log(reviewers);
    } catch (error) {}
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  const deleteReviewer = async (id) => {
    try {
      const token = localStorage.getItem("token");

      // Delete
      const update = await fetch(
        `${import.meta.env.VITE_API_URL}data/user/reviewers/delete`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            id,
          }),
        },
      );

      const upd = await update.json();

      console.log(upd);

      // Refetch after deleting
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}data/user/reviewers`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const res = await response.json();

      setReviewers(res.reviewers);
    } catch (error) {}
  };

  const downloadReviewer = async (id) => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}data/user/reviewers/download`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            id,
          }),
        },
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to download reviewer");
      }

      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = "reviewer.html";

      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);
    }
  };

  return (
    <>
      <header className="flex flex-col justify-center gap-1">
        <h1 className="text-2xl font-bold">Reviewers</h1>
        <p className="text-text-secondary text-md">
          Manage and revisit your generated study materials.
        </p>
      </header>

      {/* Search and display options */}
      <div className="flex items-center gap-4">
        <div className="with-focus w-full h-10 flex bg-neutral-bg border border-border rounded-md lg:w-[50%]">
          <svg
            className="m-2 text-text-secondary lucide lucide-search preview-icon"
            xmlns="http://www.w3.org/2000/svg"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m21 21-4.34-4.34" />
            <circle cx="11" cy="11" r="8" />
          </svg>
          <input
            className="w-full outline-none!"
            type="search"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="h-10 hidden p-1 bg-neutral-bg border border-border rounded-md lg:flex">
          <button
            className={`flex items-center justify-center rounded-md cursor-pointer ${display === "grid" ? "bg-highlight" : ""}`}
            onClick={() => setDisplay("grid")}
          >
            <svg
              className="m-2 text-text-secondary lucide lucide-grid-3x3 preview-icon"
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M3 9h18" />
              <path d="M3 15h18" />
              <path d="M9 3v18" />
              <path d="M15 3v18" />
            </svg>
          </button>
          <button
            className={`flex items-center justify-center rounded-md cursor-pointer ${display === "list" ? "bg-highlight" : ""}`}
            onClick={() => setDisplay("list")}
          >
            <svg
              className="m-2 text-text-secondary lucide lucide-list preview-icon"
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 5h.01" />
              <path d="M3 12h.01" />
              <path d="M3 19h.01" />
              <path d="M8 5h13" />
              <path d="M8 12h13" />
              <path d="M8 19h13" />
            </svg>
          </button>
        </div>
      </div>

      {/* Reviewers */}
      <div
        className={`grid grid-cols-1 gap-4 ${display === "grid" ? "lg:grid-cols-3" : "lg:grid-cols-1"}`}
        ref={popupRef}
      >
        {/* Render reviewers */}
        {filteredReviewers.map((reviewer, index) => (
          <Link
            className="group h-48 flex flex-col justify-between px-4 py-4 gap-4 bg-neutral-bg border border-border rounded-md shadow cursor-pointer transition-transform duration-300 hover:scale-101"
            key={index}
            to={`/app/reviewer/${reviewer.quizType}/${reviewer._id}`}
          >
            {/* Top */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">
                {reviewer.quizType.toUpperCase().replace("-", " ")}
              </span>
              <div className="relative">
                {/* Popup button */}
                <svg
                  className="w-5 h-5 text-text-secondary transition-colors duration-300 group-hover:text-text-secondary"
                  onClick={(event) => {
                    if (visible != index) {
                      setVisible(index);
                    } else {
                      setVisible(null);
                    }
                    event.preventDefault();
                    event.stopPropagation();
                  }}
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="1" />
                  <circle cx="19" cy="12" r="1" />
                  <circle cx="5" cy="12" r="1" />
                </svg>

                {/* Popup */}
                <div
                  className={`absolute top-full right-0 flex flex-col p-2 gap-1 bg-neutral-white border border-border rounded-md shadow z-1 ${visible === index ? "block" : "hidden"}`}
                >
                  <button
                    className="text-start text-sm cursor-pointer"
                    onClick={(event) => {
                      deleteReviewer(reviewer._id);
                      event.preventDefault();
                      event.stopPropagation();
                    }}
                  >
                    Delete
                  </button>
                  <button
                    className="text-start text-sm cursor-pointer"
                    onClick={(event) => {
                      downloadReviewer(reviewer._id);
                      event.preventDefault();
                      event.stopPropagation();
                    }}
                  >
                    Download
                  </button>
                </div>
              </div>
            </div>

            {/* Main content */}
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold">{reviewer.topic}</h2>
              <p
                className={`text-sm text-text-secondary ${
                  reviewer.description ? "block" : "block"
                }`}
              >
                {reviewer.description ? reviewer.description : "No Description"}
              </p>
              <p className="text-xs font-normal text-text-secondary">
                Date Created
              </p>
            </div>

            {/* Others */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-secondary">
                {reviewer.questions.length} items
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

export default Reviewers;
