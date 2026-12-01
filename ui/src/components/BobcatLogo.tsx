import React from "react";

export default function BobcatLogo({ size = 92 }: { size?: number }) {
  return (
    <div
      className="bobcat-hex-logo"
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        overflow: "hidden",
        flexShrink: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        border: "2px solid rgba(253, 224, 71, 0.35)",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.72)",
      }}
    >
      <img
        src="/bobcat_logo.jpeg"
        alt="Bobcat logo — ryś, Giewont i Morskie Oko"
        style={{
          width: "136%",
          height: "136%",
          objectFit: "cover",
        }}
      />
    </div>
  );
}
