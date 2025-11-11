import React, { useState, useEffect } from "react";
import "./OrganizerDashboard.css";

function OrganizerDashboard() {
  const token = localStorage.getItem("token");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("");
  const [poster, setPoster] = useState(null);
  const [posterPreview, setPosterPreview] = useState(null);
  const [myEvents, setMyEvents] = useState([]);
  const [editingEventId, setEditingEventId] = useState(null);
  const [activeNav, setActiveNav] = useState('create'); 
  const [showProfile, setShowProfile] = useState(false);
  const [showMonitor, setShowMonitor] = useState(false);
  const [monitorData, setMonitorData] = useState([]);
  const [attendeesModal, setAttendeesModal] = useState({ open: false, eventId: null, attendees: [] });
  const [selectedEventId, setSelectedEventId] = useState(null);


  const fetchMyEvents = async () => {
    if (!token) return;
    try {
      const res = await fetch("http://localhost:8080/api/my-events", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
       
        const normalized = (data || []).map((ev) => ({
          ...ev,
          
          poster: ev.poster || ev.poster_url || ev.posterUrl || null,

          registrationCount:
            typeof ev.registrations === "number"
              ? ev.registrations
              : 
              Array.isArray(ev.registrations)
              ? ev.registrations.length
              : ev.registrationCount || 0,
          
          date_time: ev.date_time || ev.dateTime || ev.date || null,
        }));
        setMyEvents(normalized);
      } else {
        console.error("Failed to fetch events");
      }
    } catch (err) {
      console.error("Error fetching events:", err);
    }
  };

  
  useEffect(() => {
    fetchMyEvents();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  
  const handlePosterChange = (e) => {
    const file = e.target.files[0];
    setPoster(file);
    if (file) setPosterPreview(URL.createObjectURL(file));
    else setPosterPreview(null);
  };

 
  const getHeaderHeight = () => {
    const dashboardEl = document.querySelector('.organizer-dashboard');
    return parseInt(getComputedStyle(dashboardEl || document.documentElement).getPropertyValue('--header-height')) || 72;
  }

 
  const scrollToElementWithOffset = (elId) => {
    const el = document.getElementById(elId);
    const headerHeight = getHeaderHeight();
    if (el) {
      const rect = el.getBoundingClientRect();
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const target = rect.top + scrollTop - (headerHeight + 16);
      window.scrollTo({ top: target, behavior: 'smooth' });
    }
  }

  const handleProfileClick = () => {
    setActiveNav('profile');
    setShowProfile(true);
  }

  const handleCreateClick = () => {
    setActiveNav('create');
    scrollToElementWithOffset('create-event-section');
  }

  const handleMyEventsClick = () => {
    setActiveNav('my-events');
    const el = document.querySelector('.events-section');
    if (el) {
     
      el.id = 'my-events-section';
    }
    scrollToElementWithOffset('my-events-section');
  }

  const handleMonitorClick = () => {
    setActiveNav('monitor');
    setShowMonitor(true);
   
    fetchMonitorData();
  }

  const fetchMonitorData = async () => {
    if (!token) return;
    try {
      const res = await fetch("http://localhost:8080/api/monitor/registrations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        console.error("Monitor fetch failed:", await res.text());
        setMonitorData([]);
        return;
      }
      const data = await res.json();
      setMonitorData(data || []);
    } catch (err) {
      console.error("Error fetching monitor data:", err);
      setMonitorData([]);
    }
  }

  const openAttendees = async (eventId) => {
    if (!token) return alert('Please log in');
    try {
      const res = await fetch(`http://localhost:8080/api/events/${eventId}/attendees`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return alert('Failed to fetch attendees: ' + (await res.text()));
      const data = await res.json();
      setAttendeesModal({ open: true, eventId, attendees: data || [] });
    } catch (err) {
      console.error(err);
      alert('Error fetching attendees');
    }
  }

  const exportAttendeesCSV = async (eventId) => {
    if (!token) return alert('Please log in');
    try {
      const res = await fetch(`http://localhost:8080/api/events/${eventId}/attendees?format=csv`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return alert('Failed to download CSV: ' + (await res.text()));
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendees_${eventId}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Error downloading CSV');
    }
  }

 
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return alert("Please log in again.");
    if (!title || !description || !date || !location)
      return alert("Please fill in all required fields.");

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("location", location);
    formData.append("category", category);
    if (poster) formData.append("poster", poster);
    formData.append("date_time", new Date(date).toISOString());

    const url = editingEventId
      ? `http://localhost:8080/api/events/${editingEventId}`
      : "http://localhost:8080/api/events";
    const method = editingEventId ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) return alert("Failed: " + (await res.text()));

      alert(
        editingEventId
          ? "✅ Event updated successfully!"
          : "✅ Event created successfully!"
      );
      setTitle("");
      setDescription("");
      setDate("");
      setLocation("");
      setCategory("");
      setPoster(null);
      setPosterPreview(null);
      setEditingEventId(null);
      fetchMyEvents();
    } catch (err) {
      console.error("Error:", err);
      alert("Something went wrong");
    }
  };


  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;
    try {
      const res = await fetch(`http://localhost:8080/api/events/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return alert("Failed to delete: " + (await res.text()));
      alert("✅ Event deleted successfully!");
      fetchMyEvents();
    } catch (err) {
      console.error("Error deleting event:", err);
      alert("Something went wrong");
    }
  };

const handleNotify = async (eventId) => {
  if (!window.confirm("Send notification emails to all registered users?")) return;

  try {
    const res = await fetch(`http://localhost:8080/api/events/notify/${eventId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      const data = await res.json();
      alert(data.message || "✅ Notifications sent successfully!");
    } else {
      const errText = await res.text();
      alert("❌ Failed: " + errText);
    }
  } catch (error) {
    console.error("Error sending notifications:", error);
    alert("Something went wrong while sending notifications.");
  }
};

  const handleEdit = (event) => {
   
    setEditingEventId(event.id);
    setSelectedEventId(event.id);
    setTitle(event.title || "");
    setDescription(event.description || "");
 
    const d = event.date_time ? event.date_time.split("T")[0] : "";
    setDate(d);
    setLocation(event.location || "");
    setCategory(event.category || "");
    setPoster(null);
    setPosterPreview(event.poster || event.poster_url || null);
    
    setActiveNav('create');
    
    setTimeout(()=> scrollToElementWithOffset('create-event-section'), 80);
  };

  return (
    <div className="organizer-dashboard">
      <div className="dashboard-header">
        <h1>Organizer Dashboard</h1>
        <div className="header-actions">
          <nav className="header-nav">
            <button id="nav-profile" className={`header-nav-btn ${activeNav==='profile'?'active':''}`} onClick={handleProfileClick}>Profile</button>
            <button id="nav-create" className={`header-nav-btn ${activeNav==='create'?'active':''}`} onClick={handleCreateClick}>Create Event</button>
            <button id="nav-myevents" className={`header-nav-btn ${activeNav==='my-events'?'active':''}`} onClick={handleMyEventsClick}>My Events</button>
            <button id="nav-monitor" className={`header-nav-btn ${activeNav==='monitor'?'active':''}`} onClick={handleMonitorClick}>Monitor</button>
          </nav>
          <div style={{marginLeft:12}}><button onClick={handleLogout} className="logout-btn">Logout</button></div>
        </div>
      </div>

      <div className="dashboard-sections">
      {/* Left side: Create / Edit Event */}
      <div id="create-event-section" className={`create-section ${activeNav==='my-events' ? 'hidden-section' : activeNav==='create' ? 'full-section' : ''}`}>
          <h2>{editingEventId ? "Edit Event" : "Create Event"}</h2>
          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Enter event title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <textarea
              placeholder="Enter description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Enter location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />
            {/* <input
              type="text"
              placeholder="Category (optional)"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            /> */}
            <select
  value={category}
  onChange={(e) => setCategory(e.target.value)}
>
  <option value="">Select Category</option>
  <option value="tech">tech</option>
  <option value="cultural">cultural</option>
  
</select>

            <input type="file" accept="image/*" onChange={handlePosterChange} />
            {posterPreview && (
              <img
                src={posterPreview}
                alt="Poster Preview"
                className="poster-preview"
              />
            )}

            <div className="form-btns">
              <button type="submit" className="create-btn">
                {editingEventId ? "Update Event" : "Create Event"}
              </button>
              {editingEventId && (
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setEditingEventId(null);
                    setTitle("");
                    setDescription("");
                    setDate("");
                    setLocation("");
                    setCategory("");
                    setPoster(null);
                    setPosterPreview(null);
                  }}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </div>
  <div className={`events-section ${activeNav==='create' ? 'hidden-section' : activeNav==='my-events' ? 'full-section' : ''}`}>
          <h2>My Events</h2>
          {myEvents.length === 0 ? (
            <p className="no-events">No events found.</p>
          ) : (
              myEvents.map((event) => (
                <div key={event.id} className={`event-item ${selectedEventId===event.id ? 'selected' : ''}`}>
                <div className="event-info">
                  {event.poster && (
                    <img
                      src={event.poster}
                      alt={event.title}
                      className="event-poster"
                    />
                  )}
                  <h3>{event.title}</h3>
                  <p>{new Date(event.date_time).toDateString()}</p>
                  <p>
                    <b>Location:</b> {event.location}
                  </p>
                  <p>
                    <b>Registrations:</b>{" "}
                    {Array.isArray(event.registrations)
                      ? event.registrations.length
                      : event.registrationCount ?? 0}
                  </p>
                </div>
                <div className="event-actions">
                  <button className="view-btn" onClick={() => handleEdit(event)}>
                    Edit
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(event.id)}
                  >
                    Delete
                  </button>
                  <button
    className="notify-btn"
    onClick={() => handleNotify(event.id)}
  >
    Notify
  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
   
      {showProfile && (
        <div className="oc-modal-backdrop" onClick={() => setShowProfile(false)}>
          <div className="oc-modal" onClick={(e)=>e.stopPropagation()}>
            <h3>Your Profile</h3>
            <p><strong>Email:</strong> {localStorage.getItem('user_email') || 'N/A'}</p>
            <p><strong>User ID:</strong> {localStorage.getItem('user_id') || 'N/A'}</p>
            <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:2}}>
              <button className="cancel-btn" onClick={()=>setShowProfile(false)}>Close</button>
              <button className="create-btn" onClick={()=>{ localStorage.removeItem('token'); localStorage.removeItem('user_id'); localStorage.removeItem('user_email'); window.location.href='/'; }}>Logout</button>
            </div>
          </div>
        </div>
      )}

  
      {showMonitor && (
        <div className="oc-modal-backdrop" onClick={() => setShowMonitor(false)}>
          <div className="oc-modal monitor-modal" onClick={(e)=>e.stopPropagation()}>
            <h3>Monitor</h3>
            <p>Registrations overview for your events</p>
            {monitorData.length === 0 ? (
              <p>No registration data to show.</p>
            ) : (
              <div className="monitor-grid">
                {monitorData.map((row) => (
                  <div className="monitor-card" key={row.event_id}>
                    <h4>{row.title || `Event ${row.event_id}`}</h4>
                    <p><strong>Registrations:</strong> {row.registration_count}</p>
                    {/* <p><strong>Last Registration:</strong> {row.last_registration_at || '—'}</p> */}
                    <div style={{display:'flex', gap:8, marginTop:8}}>
                      <button className="view-btn" onClick={()=>openAttendees(row.event_id)}>View Attendees</button>
                      <button className="create-btn" onClick={()=>exportAttendeesCSV(row.event_id)}>Export CSV</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
              <button className="cancel-btn" onClick={()=>setShowMonitor(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

 
      {attendeesModal.open && (
        <div className="oc-modal-backdrop" onClick={() => setAttendeesModal({ open:false, eventId:null, attendees:[] })}>
          <div className="oc-modal" onClick={(e)=>e.stopPropagation()}>
            <h3>Attendees for event {attendeesModal.eventId}</h3>
            <div style={{maxHeight: '50vh', overflowY: 'auto'}}>
              {attendeesModal.attendees.length === 0 ? (
                <p>No attendees yet.</p>
              ) : (
                <table style={{width:'100%'}}>
                  <thead><tr><th>Name</th><th>Email</th></tr></thead>
                  <tbody>
                    {attendeesModal.attendees.map((a, idx) => (
                      <tr key={idx}><td>{a.user_name || a.userName || a.name}</td><td>{a.user_email || a.userEmail || a.email}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div style={{display:'flex', gap:8, justifyContent:'flex-end', marginTop:12}}>
              <button className="cancel-btn" onClick={()=>setAttendeesModal({ open:false, eventId:null, attendees:[] })}>Close</button>
            </div>
          </div>
        </div>
      )}
      
      {/* <button
        className="floating-create-btn"
        onClick={() => {
          const el = document.getElementById("create-event-section");
          
          const dashboardEl = document.querySelector('.organizer-dashboard');
          const headerHeight = parseInt(getComputedStyle(dashboardEl || document.documentElement).getPropertyValue('--header-height')) || 72;
          if (el) {
            const rect = el.getBoundingClientRect();
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            const target = rect.top + scrollTop - (headerHeight + 16);
            window.scrollTo({ top: target, behavior: 'smooth' });
          }
        }}
        aria-label="Create Event"
      >
        +
      </button> */}
    </div>
  );
}

export default OrganizerDashboard;
