import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./SampleSubmissionForm.css";

const API_BASE_URL = "http://192.168.1.180:8000";
const MARKING_LABEL_FEE = 10000;

function SampleSubmissionForm() {
  const navigate = useNavigate();

  const [customer, setCustomer] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    phone_country_code: "+255",
    phone_number: "",
    email: "",
    country: "",
    region: "",
    street: "",
    is_organization: false,
    national_id: "",
    organization_name: "",
    organization_id: "",
  });

  const [samples, setSamples] = useState([
    { name: "", sample_details: "", test_type: "Chemistry", selected_parameters: [] },
  ]);

  const [testParameters, setTestParameters] = useState({ Chemistry: [], Microbiology: [] });
  const [ingredientIds, setIngredientIds] = useState({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load test parameters from backend
  useEffect(() => {
    const fetchIngredients = async () => {
      try {
        const token = localStorage.getItem("access_token");
        const res = await fetch(`${API_BASE_URL}/api/ingredients/`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: token ? `Bearer ${token}` : "",
          },
        });

        if (!res.ok) throw new Error(`Failed to load ingredients: ${res.status} ${res.statusText}`);
        const data = await res.json();
        console.log("Ingredients API response:", data); // Debug log

        // Handle both direct array and wrapped response (e.g., { results: [] })
        const ingredients = data.results || data || [];

        // Group parameters by test type
        const groupedByType = { Chemistry: [], Microbiology: [] };
        const idMap = {};

        ingredients.forEach((ing) => {
          if (!groupedByType[ing.test_type]) groupedByType[ing.test_type] = [];
          groupedByType[ing.test_type].push({
            id: ing.id,
            name: ing.name,
            price: parseFloat(ing.price),
          });
          idMap[ing.name] = ing.id;
        });

        setTestParameters(groupedByType);
        setIngredientIds(idMap);
      } catch (err) {
        console.error("Failed to load ingredients:", err);
        setError(`Failed to load test parameters: ${err.message}`);
      }
    };
    fetchIngredients();
  }, []);

  // Handle customer input
  const handleCustomerChange = (e) => {
    const { name, value, type, checked } = e.target;
    setCustomer({
      ...customer,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  // Handle sample input
  const handleSampleChange = (index, field, value) => {
    const updatedSamples = [...samples];
    updatedSamples[index][field] = value;
    if (field === "test_type") updatedSamples[index].selected_parameters = [];
    setSamples(updatedSamples);
  };

  // Handle parameter selection
  const handleParameterChange = (index, paramName) => {
    const updatedSamples = [...samples];
    const currentParams = updatedSamples[index].selected_parameters;
    if (currentParams.includes(paramName)) {
      updatedSamples[index].selected_parameters = currentParams.filter((p) => p !== paramName);
    } else {
      updatedSamples[index].selected_parameters = [...currentParams, paramName];
    }
    setSamples(updatedSamples);
  };

  // Add new sample
  const addSample = () => {
    setSamples([
      ...samples,
      { name: "", sample_details: "", test_type: "Chemistry", selected_parameters: [] },
    ]);
  };

  // Remove a sample
  const removeSample = (index) => {
    if (samples.length === 1) {
      setError("At least one sample is required.");
      return;
    }
    setSamples(samples.filter((_, i) => i !== index));
  };

  // Calculate cost for sample
  const calculateCost = (sample) => {
    const paramCost = sample.selected_parameters.reduce((acc, p) => {
      const price = testParameters[sample.test_type]?.find((param) => param.name === p)?.price || 0;
      return acc + price;
    }, 0);
    return paramCost + MARKING_LABEL_FEE;
  };

  // Total cost
  const totalAmount = samples.reduce((acc, s) => acc + calculateCost(s), 0);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    navigate("/login");
  };

  // Submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    // Validation
    if (!customer.first_name || !customer.last_name || !customer.phone_number || !customer.country) {
      setError("Please fill in all required fields.");
      setIsSubmitting(false);
      return;
    }
    if (customer.is_organization && (!customer.organization_name || !customer.organization_id)) {
      setError("Organization name and ID are required for organization profiles.");
      setIsSubmitting(false);
      return;
    }
    if (!customer.is_organization && !customer.national_id) {
      setError("National ID is required for individuals.");
      setIsSubmitting(false);
      return;
    }
    if (!samples.every((s) => s.name && s.selected_parameters.length > 0)) {
      setError("Each sample must have a name and at least one test parameter.");
      setIsSubmitting(false);
      return;
    }

    // Payload
    const payload = {
      customer: { ...customer },
      samples: samples.map((s) => ({
        name: s.name,
        sample_details: s.sample_details,
        test_type: s.test_type,
        selected_parameters: s.selected_parameters.map((p) => ingredientIds[p]),
        marking_label_fee: MARKING_LABEL_FEE,
      })),
      total_amount: totalAmount,
    };

    try {
      const token = localStorage.getItem("access_token");
      const res = await fetch(`${API_BASE_URL}/api/customer/submit-sample/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Submission error:", data);
        setError(data.error || "Submission failed.");
        setIsSubmitting(false);
        return;
      }

      alert("✅ Sample submitted successfully. Waiting for Registrar approval.");
      navigate("/");
    } catch (err) {
      console.error("Network error:", err);
      setError(`Network error: ${err.message}. Try again.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="flex justify-end items-center gap-4 p-4 bg-white border-b border-gray-200">
        <button
          className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
          onClick={handleLogout}
        >
          Logout
        </button>
      </header>

      <form
        onSubmit={handleSubmit}
        className="form-container max-w-3xl mx-auto p-6 bg-white rounded-lg shadow-md"
      >
        <h2 className="form-header text-2xl font-bold mb-6">Customer Information</h2>

        {/* Customer fields */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <input
            name="first_name"
            placeholder="First Name *"
            value={customer.first_name}
            onChange={handleCustomerChange}
            required
            className="p-2 border rounded"
          />
          <input
            name="middle_name"
            placeholder="Middle Name"
            value={customer.middle_name}
            onChange={handleCustomerChange}
            className="p-2 border rounded"
          />
          <input
            name="last_name"
            placeholder="Last Name *"
            value={customer.last_name}
            onChange={handleCustomerChange}
            required
            className="p-2 border rounded"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="flex">
            <select
              name="phone_country_code"
              value={customer.phone_country_code}
              onChange={handleCustomerChange}
              className="p-2 border rounded"
            >
              <option value="+255">+255</option>
              <option value="+254">+254</option>
              <option value="+256">+256</option>
            </select>
            <input
              name="phone_number"
              placeholder="Phone Number *"
              value={customer.phone_number}
              onChange={handleCustomerChange}
              required
              className="p-2 border rounded flex-1"
            />
          </div>
          <input
            name="email"
            placeholder="Email"
            value={customer.email}
            onChange={handleCustomerChange}
            type="email"
            className="p-2 border rounded"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <input
            name="country"
            placeholder="Country *"
            value={customer.country}
            onChange={handleCustomerChange}
            required
            className="p-2 border rounded"
          />
          <input
            name="region"
            placeholder="Region"
            value={customer.region}
            onChange={handleCustomerChange}
            className="p-2 border rounded"
          />
          <input
            name="street"
            placeholder="Street"
            value={customer.street}
            onChange={handleCustomerChange}
            className="p-2 border rounded"
          />
        </div>
        <label className="mb-4 flex items-center gap-2">
          <input
            type="checkbox"
            name="is_organization"
            checked={customer.is_organization}
            onChange={handleCustomerChange}
          />
          Is this an organization?
        </label>
        {customer.is_organization ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <input
              name="organization_name"
              placeholder="Organization Name *"
              value={customer.organization_name}
              onChange={handleCustomerChange}
              required
              className="p-2 border rounded"
            />
            <input
              name="organization_id"
              placeholder="Organization ID *"
              value={customer.organization_id}
              onChange={handleCustomerChange}
              required
              className="p-2 border rounded"
            />
          </div>
        ) : (
          <input
            name="national_id"
            placeholder="National ID *"
            value={customer.national_id}
            onChange={handleCustomerChange}
            required
            className="p-2 border rounded mb-4"
          />
        )}

        {/* Samples */}
        <h2 className="text-xl font-bold mb-4">Samples</h2>
        {samples.map((sample, idx) => (
          <div key={idx} className="border border-gray-200 p-4 rounded-lg mb-4">
            <input
              placeholder="Sample Name *"
              value={sample.name}
              onChange={(e) => handleSampleChange(idx, "name", e.target.value)}
              required
              className="p-2 border rounded w-full mb-2"
            />
            <textarea
              placeholder="Sample Details"
              value={sample.sample_details}
              onChange={(e) => handleSampleChange(idx, "sample_details", e.target.value)}
              className="p-2 border rounded w-full mb-2"
            />
            <select
              value={sample.test_type}
              onChange={(e) => handleSampleChange(idx, "test_type", e.target.value)}
              className="p-2 border rounded w-full mb-2"
            >
              <option value="Chemistry">Chemistry</option>
              <option value="Microbiology">Microbiology</option>
            </select>
            <div className="flex flex-col gap-2 mt-2">
              {testParameters[sample.test_type]?.length > 0 ? (
                testParameters[sample.test_type].map((param) => (
                  <label key={param.name} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={sample.selected_parameters.includes(param.name)}
                      onChange={() => handleParameterChange(idx, param.name)}
                    />
                    {param.name} (Tsh {param.price})
                  </label>
                ))
              ) : (
                <p>No parameters available for {sample.test_type}</p>
              )}
            </div>
            <p className="font-bold mt-2">Sample Cost: Tsh {calculateCost(sample)}</p>
            {samples.length > 1 && (
              <button
                type="button"
                onClick={() => removeSample(idx)}
                className="bg-red-500 text-white px-2 py-1 mt-2 rounded"
              >
                Remove Sample
              </button>
            )}
          </div>
        ))}

        <button
          type="button"
          onClick={addSample}
          className="bg-blue-500 text-white px-4 py-2 rounded mb-4"
        >
          + Add Another Sample
        </button>

        <h3 className="text-lg font-bold mb-4">Total Amount: Tsh {totalAmount}</h3>
        {error && <p className="text-red-500 mb-4">{error}</p>}

        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          {isSubmitting ? "Submitting..." : "Submit Samples"}
        </button>
      </form>
    </div>
  );
}

export default SampleSubmissionForm;