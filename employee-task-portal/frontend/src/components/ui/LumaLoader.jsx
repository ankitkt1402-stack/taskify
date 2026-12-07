import "./LumaLoader.css";

export function LumaLoader({ text = "Loading..." }) {
  return (
    <div className="luma-loader-wrap" role="status" aria-live="polite">
      <div className="luma-spinner" aria-hidden="true">
        <div className="luma-spinner-ring" />
        <div className="luma-spinner-ring" />
        <div className="luma-spinner-ring" />
      </div>
      {text && <p className="luma-loader-label">{text}</p>}
    </div>
  );
}
