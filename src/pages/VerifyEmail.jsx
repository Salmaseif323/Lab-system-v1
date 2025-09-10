import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const API_BASE_URL = "http://192.168.1.180:8000";

function VerifyEmail() {
  const { token } = useParams(); // token will come from URL: /verify-email/:token
  const navigate = useNavigate();
  const [message, setMessage] = useState("Verifying your email...");
  const [error, setError] = useState(null);

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/verify-email/${token}/`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });
        const data = await response.json();

        if (response.ok) {
          setMessage("✅ Email verified successfully! Redirecting to login...");
          setTimeout(() => navigate("/login"), 3000);
        } else {
          setError(data.error || "Invalid or expired verification link.");
        }
      } catch (err) {
        setError("Network error. Please check your connection.");
      }
    };

    if (token) {
      verifyEmail();
    } else {
      setError("Invalid verification request.");
    }
  }, [token, navigate]);

  return (
    <div className="verify-container flex items-center justify-center min-h-screen bg-gray-100">
      <div className="verify-card bg-white p-8 rounded shadow text-center">
        <h2 className="text-2xl font-bold mb-4">Email Verification</h2>
        {error ? (
          <p className="text-red-500">{error}</p>
        ) : (
          <p className="text-green-600">{message}</p>
        )}
      </div>
    </div>
  );
}

export default VerifyEmail;