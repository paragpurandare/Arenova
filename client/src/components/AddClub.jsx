// ─── ADD CLUB ───────────────────────────────────────────────────────────────
// Club registration form with Ola Maps integration. Supports two modes:
//   1. Standalone (default) — renders its own form container + submit button
//   2. Embedded (`embedded` prop) — renders form fields only, for use inside
//      a Modal. The parent Modal provides the title and close button.
//
// The map integration (MapModalWrapper → OlaMap) is fully preserved and works
// identically in both modes. Location data flows: OlaMap → MapModalWrapper →
// handleLocationUpdate → form state → payload on submit.
import React, { useState } from "react";
import MapModalWrapper from "./MapModalWrapper";
import Field from "./ui/Field";
import Input from "./ui/Input";
import Button from "./ui/Button";
import { useAuth } from "../context/AuthContext";
import { createClub } from "../services/clubService";

const AddClub = ({ embedded = false, onSuccess }) => {
    // Stores all form values with robust initial location defaults
    const [form, setForm] = useState({
        clubName: "",
        description: "",
        basePrice: "350",
        lat: "18.651710",
        lng: "73.749372",
        address: "Ravet, Pimpri-Chinchwad, Pune",
        city: "Pune",
        state: "Maharashtra",
        country: "India",
        pincode: "411044",
        placeId: "",
        imageUrl: "",
        managementType: "SELF",
        managerName: "",
        managerEmail: "",
        managerPhone: "",
    });

    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState(null);

    const { user, token } = useAuth();

    // Called by MapModalWrapper when the map pin drops or is dragged. Uses
    // Ola Maps reverse-geocode API to turn lat/lng into structured address.
    const handleLocationUpdate = async (lat, lng) => {
        const apiKey = import.meta.env.VITE_OLAMAPS_API_KEY;

        try {
            const res = await fetch(
                `https://api.olamaps.io/places/v1/reverse-geocode?latlng=${lat},${lng}&api_key=${apiKey}`
            );
            const data = await res.json();
            const primaryResult = data.results?.[0];
            const components = primaryResult?.address_components || [];

            const city = components.find((c) => c.types.includes("locality"))?.long_name || "";
            const state = components.find((c) => c.types.includes("administrative_area_level_1"))?.long_name || "";
            const country = components.find((c) => c.types.includes("country"))?.long_name || "";
            const pincode = components.find((c) => c.types.includes("postal_code"))?.long_name || "";

            setForm((prev) => ({
                ...prev,
                lat: Number(lat).toFixed(6),
                lng: Number(lng).toFixed(6),
                address: primaryResult?.formatted_address || prev.address,
                city: city || prev.city,
                state: state || prev.state,
                country: country || prev.country,
                pincode: pincode || prev.pincode,
                placeId: primaryResult?.place_id || prev.placeId,
            }));
        } catch (err) {
            console.error("Geocoding fetch failure:", err);
            // Even if geocoding network fails, still update coordinates
            setForm((prev) => ({
                ...prev,
                lat: Number(lat).toFixed(6),
                lng: Number(lng).toFixed(6),
            }));
        }
    };

    // Form submission — packages the payload to match the backend ClubRequestDTO
    // and POSTs to /api/clubs. Shows success/error feedback inline.
    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setFeedback(null);

        const authToken = token || localStorage.getItem("arenova_jwt");
        const ownerId = user?.ownerId || user?.id || user?.userId || user?._id || user?.owner?.id;

        if (!authToken) {
            setFeedback({ type: "error", msg: "Please log in again before creating a club." });
            setSubmitting(false);
            return;
        }

        if (!ownerId) {
            setFeedback({ type: "error", msg: "Owner profile could not be resolved. Please log in again." });
            setSubmitting(false);
            return;
        }

        const payload = {
            name: form.clubName,
            description: form.description,
            latitude: parseFloat(form.lat) || 18.651710,
            longitude: parseFloat(form.lng) || 73.749372,
            address: form.address || "Pune, Maharashtra",
            city: form.city || "Pune",
            state: form.state || "Maharashtra",
            country: form.country || "India",
            pincode: form.pincode || "411044",
            placeId: form.placeId,
            imageUrl: form.imageUrl || "https://images.pexels.com/photos/209977/pexels-photo-209977.jpeg",
            basePrice: Number(form.basePrice) || 350,
            ownerId,
        };

        try {
            await createClub(payload);
            setFeedback({ type: "success", msg: "Club registered successfully!" });
            onSuccess?.();
        } catch (err) {
            const msg = err.response?.data?.message || err.response?.data?.error || "Server error. Is the backend running?";
            setFeedback({ type: "error", msg });
        } finally {
            setSubmitting(false);
        }
    };

    // Editable location input factory that allows manual typing or map auto-fill
    const editableLocationInput = (field, placeholder, value) => (
        <Input
            placeholder={placeholder}
            value={value}
            onChange={(e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))}
        />
    );

    // The form fields are shared between standalone and embedded modes.
    const formFields = (
        <>
            <Field label="Club Name" required>
                <Input
                    placeholder="e.g. Parag Sports Arena"
                    value={form.clubName}
                    onChange={(e) => setForm({ ...form, clubName: e.target.value })}
                    required
                />
            </Field>

            <Field label="Description">
                <Input
                    placeholder="Premium badminton courts, turf, and more"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
            </Field>

            <Field label="Base Price (₹ per hour)">
                <Input
                    type="number"
                    placeholder="350"
                    value={form.basePrice}
                    onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                />
            </Field>

            {/* ─── Map integration ─── */}
            <Field label="Club Location (Interactive Ola Map)">
                <MapModalWrapper onLocationSelected={handleLocationUpdate} />
            </Field>

            {/* ─── Coordinates ─── */}
            <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
                <div style={{ flex: 1 }}>
                    <Field label="Latitude">{editableLocationInput("lat", "18.651710", form.lat)}</Field>
                </div>
                <div style={{ flex: 1 }}>
                    <Field label="Longitude">{editableLocationInput("lng", "73.749372", form.lng)}</Field>
                </div>
            </div>

            {/* ─── Address fields ─── */}
            <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
                <div style={{ flex: 1 }}>
                    <Field label="City">{editableLocationInput("city", "City (e.g. Pune)", form.city)}</Field>
                </div>
                <div style={{ flex: 1 }}>
                    <Field label="Pincode">{editableLocationInput("pincode", "Pincode (e.g. 411044)", form.pincode)}</Field>
                </div>
            </div>
            <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
                <div style={{ flex: 1 }}>
                    <Field label="State">{editableLocationInput("state", "State", form.state)}</Field>
                </div>
                <div style={{ flex: 1 }}>
                    <Field label="Country">{editableLocationInput("country", "Country", form.country)}</Field>
                </div>
            </div>
            <Field label="Full Address">
                {editableLocationInput("address", "Full Address / Street Landmark", form.address)}
            </Field>

            {/* ─── Feedback message ─── */}
            {feedback && (
                <div
                    style={{
                        padding: "12px 16px",
                        borderRadius: "10px",
                        marginBottom: "16px",
                        fontSize: "14px",
                        fontWeight: 600,
                        background: feedback.type === "success" ? "#E1F5EE" : "#FCEBEB",
                        color: feedback.type === "success" ? "#0F6E56" : "#A32D2D",
                    }}
                >
                    {feedback.msg}
                </div>
            )}

            {/* ─── Submit button ─── */}
            <Button type="submit" fullWidth size="lg" disabled={submitting}>
                {submitting ? "Saving…" : "Save Club"}
            </Button>
        </>
    );

    // In embedded mode, render just the form fields (the parent Modal provides
    // the container). In standalone mode, wrap in a form with heading.
    if (embedded) {
        return <form onSubmit={handleFormSubmit}>{formFields}</form>;
    }

    return (
        <form
            onSubmit={handleFormSubmit}
            style={{
                maxWidth: "520px",
                margin: "40px auto",
                padding: "32px",
                border: "1px solid #f0ede6",
                borderRadius: "20px",
                background: "#fff",
                boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
            }}
        >
            <h2 style={{ textAlign: "center", margin: "0 0 24px", fontSize: "22px", fontWeight: 800, color: "#08060d" }}>
                Register Your Club
            </h2>
            {formFields}
        </form>
    );
};

export default AddClub;
