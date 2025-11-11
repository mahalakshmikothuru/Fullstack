
import React, { useEffect, useState } from "react";
import "./UserDashboard.css";

const handleLogout = () => {
  localStorage.removeItem("token");
  window.location.href = "/";
};

function UserDashboard() {
  const [events, setEvents] = useState([]);
  const [registeredEvents, setRegisteredEvents] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [registeredError, setRegisteredError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  

  useEffect(() => {
    fetch("http://localhost:8080/api/all-events")
      .then((res) => res.json())
      .then((data) => {
        setEvents(data || []);
      })
      .catch((err) => console.error("Error fetching events:", err));
  }, []);

  useEffect(() => {
    const fetchRegistered = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const res = await fetch("http://localhost:8080/api/my-registrations", {
          headers: { Authorization: "Bearer " + token },
        });
        if (res.ok) {
          const data = await res.json();
          setRegisteredEvents(data || []);
          setRegisteredError(null);
        } else {
          const body = await res.text();
          console.error("Failed to fetch registered events", res.status, body);
          setRegisteredEvents([]);
          setRegisteredError(`Failed to fetch registered events: ${res.status} ${body}`);
        }
      } catch (err) {
        console.error("Error fetching registered events:", err);
        setRegisteredError(err.message || String(err));
      }
    };
    if (activeTab === "registered") fetchRegistered();
  }, [activeTab]);

  const handleRegister = async (eventId) => {
    const token = localStorage.getItem("token");
    const userId = localStorage.getItem("user_id");
    const userName = localStorage.getItem("user_name");
    try {
      const res = await fetch("http://localhost:8080/api/register-event", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({
          user_id: parseInt(userId),
          event_id: eventId,
          user_name: userName,
        }),
      });

      if (res.status === 200) {
        alert("✅ Thank you for registering!");
      } else if (res.status === 409) {
        alert("⚠️ Already registered for this event.");
      } else {
        alert("❌ Something went wrong. Please try again.");
      }
    } catch (err) {
      console.error("Registration error:", err);
      alert("❌ Registration failed.");
    }
  };

  const displayedEvents = activeTab === "all" ? events : registeredEvents;

  return (
    <div className="dashboard-container">
      {/* Header / Navbar */}
      <header className="navbar">
        <h2 className="logo">Event Management System</h2>
        <div className="nav-buttons">
          <button onClick={() => setActiveTab("profile")}>Profile</button>
          <button onClick={() => setActiveTab("all")}>All Events</button>
          <button onClick={() => setActiveTab("registered")}>Registered Events</button>
        </div>
        <input
          type="text"
          className="search-bar"
          placeholder="Search events..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </header>

      
      <main className="main-content">
        <h2>
          {activeTab === "all" ? "All Events" : "My Registered Events"}
          {activeTab === "all" && (
            <span className="event-count"> ({events.length} events)</span>
          )}
        </h2>

        {displayedEvents.length === 0 ? (
          <p className="no-events">
            {activeTab === "registered"
              ? registeredError || "You have not registered for any events."
              : "No events available at the moment."}
          </p>
        ) : (
          <div className="event-grid">
            {displayedEvents.map((event) => (
              <div className="event-card" key={event.id}>
                {event.poster_url ? (
                  <img
                    src={event.poster_url}
                    alt={event.title}
                    className="event-image"
                  />
                ) : (
                  <div className="no-image">No Image Available</div>
                )}
                <div className="event-details">
                  <h3>{event.title}</h3>
                  <p className="event-description">{event.description}</p>
                  <p>📅 {event.date_time ? new Date(event.date_time).toLocaleDateString() : "N/A"}</p>
                  <p>📍 {event.location}</p>
                  {activeTab === "all" && (
                    <button
                      className="register-btn"
                      onClick={() => handleRegister(event.id)}
                    >
                      Register
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default UserDashboard;
