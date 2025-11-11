
import { jwtDecode } from "jwt-decode";


import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route, useNavigate } from "react-router-dom";
import OrganizerDashboard from "./OrganizerDashboard";
import UserDashboard from "./UserDashboard"; 
import "./App.css";


function AuthForm() {
  const [isSignup, setIsSignup] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "user"
  });

  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  
  const handleSubmit = async (e) => {
  e.preventDefault();
  const url = isSignup
    ? "http://localhost:8080/api/signup"
    : "http://localhost:8080/api/signin";

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(formData)
  });

  if (isSignup) {
    const text = await res.text();
    alert(text);
    setIsSignup(false); 
  } else {
    const data = await res.json();

    if (data.token) {
      localStorage.setItem("token", data.token);
      alert("Signin successful ✅");

     
      const decoded = jwtDecode(data.token);
      const role = decoded?.role;
     
      if (decoded?.user_id) localStorage.setItem('user_id', decoded.user_id);
      if (decoded?.email) localStorage.setItem('user_email', decoded.email);

 
      if (role === "organizer") {
        navigate("/organizer-dashboard");
      } else {
        navigate("/user-dashboard");
      }
    } else {
      alert("Login failed");
    }
  }
};

  return (
    
    <div className="container">
    <h1>Welcome to Event Management System</h1>
      <form className="form" onSubmit={handleSubmit}>
        <h2>{isSignup ? "Sign Up" : "Sign In"}</h2>

        {isSignup && (
          <>
            <label>Name</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} required />
            <label>Role</label>
            <select name="role" value={formData.role} onChange={handleChange}>
              <option value="user">User</option>
              <option value="organizer">Organizer</option>
            </select>
          </>
        )}

        <label>Email</label>
        <input type="email" name="email" value={formData.email} onChange={handleChange} required />

        <label>Password</label>
        <input type="password" name="password" value={formData.password} onChange={handleChange} required />

        <button type="submit">{isSignup ? "Sign Up" : "Sign In"}</button>

        <p>
          {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
          <span className="toggle" onClick={() => setIsSignup(!isSignup)}>
            {isSignup ? "Sign In" : "Sign Up"}
          </span>
        </p>
      </form>
    </div>
  );
}
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<AuthForm />} />
        <Route path="/organizer-dashboard" element={<OrganizerDashboard />} />
        <Route path="/user-dashboard" element={<UserDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;

