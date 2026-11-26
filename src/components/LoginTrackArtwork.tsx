"use client";

export function LoginTrackArtwork() {
  return (
    <div className="login-scene-art" aria-hidden="true">
      {/* Kanan Atas: Unsur Sistem Cerdas (Node Jaringan Syaraf & Bintang Logika Emas) */}
      <svg
        className="art-ai-top-right"
        viewBox="0 0 280 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Garis koneksi neural */}
        <path
          d="M52 130 L122 86 L186 124 M122 86 L195 46 M122 86 L92 38"
          stroke="#6A7FC0"
          strokeWidth="2.5"
          strokeDasharray="5 4"
          opacity="0.7"
        />
        {/* Bintang 4-sisi besar (gaya ilustrasi referensi dalam palet emas & periwinkle) */}
        <path
          d="M198 18 C202 52 212 62 246 66 C212 70 202 80 198 114 C194 80 184 70 150 66 C184 62 194 52 198 18 Z"
          fill="#F7B700"
          stroke="#D99B00"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M198 34 C200 54 206 60 226 66 C206 69 200 76 198 96"
          stroke="#FFF3C4"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.75"
        />

        {/* Bintang sedang */}
        <path
          d="M124 54 C126 74 132 80 152 82 C132 84 126 90 124 110 C122 90 116 84 96 82 C116 80 122 74 124 54 Z"
          fill="#F7B700"
          stroke="#D99B00"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Bintang / Node kecil kiri */}
        <path
          d="M174 114 C176 132 182 138 200 140 C182 142 176 148 174 166 C172 148 166 142 148 140 C166 138 172 132 174 114 Z"
          fill="#F7B700"
          stroke="#D99B00"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Node Neural Network Periwinkle & Navy */}
        <circle cx="52" cy="130" r="10" fill="#6A7FC0" stroke="#011E60" strokeWidth="2.5" />
        <circle cx="52" cy="130" r="3.5" fill="#F2F1EF" />
        <circle cx="92" cy="38" r="8" fill="#6A7FC0" stroke="#011E60" strokeWidth="2.5" />
        <circle cx="92" cy="38" r="2.8" fill="#F7B700" />
        <circle cx="236" cy="136" r="7" fill="#011E60" stroke="#6A7FC0" strokeWidth="2.5" />
      </svg>

      {/* Kiri Bawah (mengintip di belakang gelombang navy): Unsur Embedded System */}
      <svg
        className="art-embedded-left"
        viewBox="0 0 360 250"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Board Mikrokontroler (miring sedikit ke kiri) */}
        <g transform="translate(36 32) rotate(-9 95 100)">
          {/* Port USB atas */}
          <rect x="74" y="-12" width="42" height="22" rx="4" fill="#CBD5E1" stroke="#011E60" strokeWidth="3" />
          <rect x="82" y="-6" width="10" height="8" rx="1.5" fill="#011E60" />
          <rect x="98" y="-6" width="10" height="8" rx="1.5" fill="#011E60" />

          {/* PCB Utama */}
          <rect x="20" y="6" width="150" height="205" rx="12" fill="#0B2E7A" stroke="#011E60" strokeWidth="3.5" />
          <rect x="29" y="15" width="132" height="187" rx="8" stroke="#6A7FC0" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.6" />

          {/* Pin Header Gold Kiri & Kanan */}
          {[32, 48, 64, 80, 96, 112, 128, 144, 160].map((py) => (
            <g key={py}>
              <rect x="8" y={py} width="15" height="9" rx="2" fill="#F7B700" stroke="#011E60" strokeWidth="2" />
              <rect x="167" y={py} width="15" height="9" rx="2" fill="#F7B700" stroke="#011E60" strokeWidth="2" />
            </g>
          ))}

          {/* Chip IC Utama di Tengah */}
          <rect x="55" y="58" width="80" height="80" rx="8" fill="#011E60" stroke="#F7B700" strokeWidth="2.5" />
          <rect x="66" y="69" width="58" height="58" rx="4" fill="#173D8F" />
          <text
            x="95"
            y="103"
            textAnchor="middle"
            fill="#F7B700"
            fontSize="14"
            fontWeight="700"
            fontFamily="var(--font-sans), Poppins, sans-serif"
          >
            MCU
          </text>

          {/* Jalur PCB & LED Indikator */}
          <path d="M95 58 V30 M68 138 V170 M122 138 V170" stroke="#F7B700" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="50" cy="34" r="6" fill="#F7B700" />
          <circle cx="140" cy="34" r="6" fill="#6A7FC0" />
        </g>

        {/* Sensor Ultrasonik / Modul IoT di sebelah kanan board */}
        <g transform="translate(182 88) rotate(8 75 65)">
          <rect x="6" y="14" width="138" height="86" rx="10" fill="#6A7FC0" stroke="#011E60" strokeWidth="3.5" />
          <circle cx="44" cy="57" r="24" fill="#F2F1EF" stroke="#011E60" strokeWidth="3" />
          <circle cx="44" cy="57" r="15" fill="#011E60" />
          <circle cx="44" cy="57" r="6" fill="#F7B700" />

          <circle cx="106" cy="57" r="24" fill="#F2F1EF" stroke="#011E60" strokeWidth="3" />
          <circle cx="106" cy="57" r="15" fill="#011E60" />
          <circle cx="106" cy="57" r="6" fill="#F7B700" />

          {/* Pin Sensor */}
          <rect x="52" y="98" width="8" height="22" fill="#F7B700" stroke="#011E60" strokeWidth="1.5" />
          <rect x="66" y="98" width="8" height="22" fill="#F7B700" stroke="#011E60" strokeWidth="1.5" />
          <rect x="80" y="98" width="8" height="22" fill="#F7B700" stroke="#011E60" strokeWidth="1.5" />
          <rect x="94" y="98" width="8" height="22" fill="#F7B700" stroke="#011E60" strokeWidth="1.5" />
        </g>
      </svg>

      {/* Kanan Bawah (mengintip di belakang gelombang navy): Unsur Jaringan & Digital Forensik */}
      <svg
        className="art-network-right"
        viewBox="0 0 360 250"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Perisai Keamanan & Lensa Forensik Digital */}
        <g transform="translate(38 56) rotate(-7 80 90)">
          <path
            d="M80 10 L138 32 V86 C138 128 112 156 80 170 C48 156 22 128 22 86 V32 L80 10 Z"
            fill="#6A7FC0"
            stroke="#011E60"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M80 24 L124 41 V84 C124 118 103 141 80 153 C57 141 36 118 36 84 V41 L80 24 Z"
            fill="#0B2E7A"
          />
          {/* Gembok / Kunci Bukti Digital */}
          <rect x="58" y="80" width="44" height="36" rx="6" fill="#F7B700" stroke="#011E60" strokeWidth="2.5" />
          <path
            d="M67 80 V68 C67 59 73 53 80 53 C87 53 93 59 93 68 V80"
            stroke="#F2F1EF"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="80" cy="96" r="4.5" fill="#011E60" />
        </g>

        {/* Router & Server Jaringan (miring ke kanan) */}
        <g transform="translate(158 34) rotate(8 90 100)">
          {/* Antena Router */}
          <rect x="44" y="-8" width="12" height="58" rx="6" fill="#011E60" stroke="#011E60" strokeWidth="2" />
          <rect x="124" y="-14" width="12" height="64" rx="6" fill="#011E60" stroke="#011E60" strokeWidth="2" />
          {/* Gelombang Sinyal */}
          <path d="M26 8 C16 -2 16 -14 26 -24" stroke="#F7B700" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M154 4 C164 -6 164 -18 154 -28" stroke="#F7B700" strokeWidth="3.5" strokeLinecap="round" />

          {/* Badan Server / Switch Rack */}
          <rect x="18" y="44" width="144" height="160" rx="12" fill="#F2F1EF" stroke="#011E60" strokeWidth="3.5" />
          {/* Slot Rack 1 */}
          <rect x="30" y="60" width="120" height="34" rx="6" fill="#011E60" />
          <circle cx="44" cy="77" r="4.5" fill="#F7B700" />
          <circle cx="58" cy="77" r="4.5" fill="#6A7FC0" />
          <rect x="92" y="71" width="14" height="12" rx="2" fill="#6A7FC0" />
          <rect x="111" y="71" width="14" height="12" rx="2" fill="#6A7FC0" />
          <rect x="130" y="71" width="14" height="12" rx="2" fill="#F7B700" />

          {/* Slot Rack 2 */}
          <rect x="30" y="106" width="120" height="34" rx="6" fill="#0B2E7A" />
          <circle cx="44" cy="123" r="4.5" fill="#F7B700" />
          <circle cx="58" cy="123" r="4.5" fill="#F7B700" />
          <rect x="92" y="117" width="48" height="12" rx="3" fill="#6A7FC0" opacity="0.7" />
        </g>

        {/* Kaca Pembesar Forensik */}
        <g transform="translate(215 102)">
          <circle cx="44" cy="44" r="28" fill="#E9EDF8" stroke="#F7B700" strokeWidth="5" />
          <circle cx="44" cy="44" r="28" stroke="#011E60" strokeWidth="2" />
          <path d="M32 42 H56 M36 52 H50" stroke="#011E60" strokeWidth="3" strokeLinecap="round" />
          <line x1="65" y1="65" x2="90" y2="90" stroke="#011E60" strokeWidth="8" strokeLinecap="round" />
        </g>
      </svg>

      {/* Gelombang Lengkung Navy di Bagian Bawah (Sesuai Konsep Referensi) */}
      <svg
        className="art-bottom-wave"
        viewBox="0 0 1440 210"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M0 95 C 340 -10, 1100 -10, 1440 95 L 1440 210 L 0 210 Z"
          fill="#011E60"
        />
        <path
          d="M0 95 C 340 -10, 1100 -10, 1440 95"
          stroke="#F7B700"
          strokeWidth="4"
          fill="none"
        />
      </svg>
    </div>
  );
}
