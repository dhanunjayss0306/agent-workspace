'use client';

import React from 'react';
import type { Side } from '@do4you/scoring-engine';

interface CourtBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const COURT_BOXES: Record<'singles' | 'doubles', Record<'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight', CourtBox>> = {
  singles: {
    topLeft: { x: 41, y: 14, w: 119, h: 128 },
    topRight: { x: 160, y: 14, w: 119, h: 128 },
    bottomLeft: { x: 41, y: 208, w: 119, h: 128 },
    bottomRight: { x: 160, y: 208, w: 119, h: 128 },
  },
  doubles: {
    topLeft: { x: 20, y: 36, w: 140, h: 106 },
    topRight: { x: 160, y: 36, w: 140, h: 106 },
    bottomLeft: { x: 20, y: 208, w: 140, h: 106 },
    bottomRight: { x: 160, y: 208, w: 140, h: 106 },
  },
};

function StickFigure({
  x,
  y,
  hasRacket = false,
  fill = '#FFFFFF',
  stroke = '#0F172A',
}: {
  x: number;
  y: number;
  hasRacket?: boolean;
  fill?: string;
  stroke?: string;
}) {
  return (
    <g
      style={{
        transform: `translate(${x}px, ${y}px)`,
        transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      stroke={stroke}
      strokeWidth="2.4"
      strokeLinecap="round"
      fill="none"
    >
      <circle cx="0" cy="-14" r="5.5" fill={fill} />
      <line x1="0" y1="-8.5" x2="0" y2="5" />
      <line x1="0" y1="-5" x2="-8" y2="1" />
      {hasRacket ? (
        <>
          <line x1="0" y1="-5" x2="9" y2="-12" />
          <ellipse cx="13" cy="-17" rx="5" ry="7" transform="rotate(20 13 -17)" fill="rgba(255,255,255,0.22)" />
        </>
      ) : (
        <line x1="0" y1="-5" x2="8" y2="1" />
      )}
      <line x1="0" y1="5" x2="-6" y2="18" />
      <line x1="0" y1="5" x2="6" y2="18" />
    </g>
  );
}

export function BadmintonCourtDiagram({
  serverSide,
  serviceCourt,
  sideAName,
  sideBName,
  isDoubles,
}: {
  serverSide: Side;
  serviceCourt: 'left' | 'right';
  sideAName: string;
  sideBName: string;
  isDoubles: boolean;
}) {
  const mode = isDoubles ? 'doubles' : 'singles';
  const boxes = COURT_BOXES[mode];

  const serverHalf = serverSide === 'A' ? 'bottom' : 'top';
  const receiverHalf = serverSide === 'A' ? 'top' : 'bottom';

  const viewerServerLR =
    serverHalf === 'bottom'
      ? serviceCourt === 'right'
        ? 'Right'
        : 'Left'
      : serviceCourt === 'right'
      ? 'Left'
      : 'Right';
  const viewerReceiverLR = viewerServerLR === 'Right' ? 'Left' : 'Right';

  const serveKey = `${serverHalf}${viewerServerLR}` as keyof typeof boxes;
  const receiveKey = `${receiverHalf}${viewerReceiverLR}` as keyof typeof boxes;

  const sBox = boxes[serveKey];
  const rBox = boxes[receiveKey];

  const scx = sBox.x + sBox.w / 2;
  const scy = sBox.y + sBox.h / 2;
  const rcx = rBox.x + rBox.w / 2;
  const rcy = rBox.y + rBox.h / 2;

  const partnerKey = `${serverHalf}${viewerServerLR === 'Right' ? 'Left' : 'Right'}` as keyof typeof boxes;
  const rPartnerKey = `${receiverHalf}${viewerReceiverLR === 'Right' ? 'Left' : 'Right'}` as keyof typeof boxes;
  const pBox = boxes[partnerKey];
  const rpBox = boxes[rPartnerKey];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#0F172A]">Live Court &amp; Service Positions</h3>
          <p className="text-[11px] text-slate-500">
            {isDoubles ? 'Doubles (4 stickmen)' : 'Singles (2 stickmen)'} • Auto-updates on every point
          </p>
        </div>
        <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[#0071E3] text-[11px] font-bold uppercase shrink-0">
          {serviceCourt} Box
        </span>
      </div>

      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 max-w-[280px] mx-auto px-1">
        <span>Top: {sideBName}</span>
        <span>Bottom: {sideAName}</span>
      </div>

      <svg
        viewBox="0 0 320 350"
        className="w-full max-w-[280px] h-auto mx-auto block rounded-lg border border-slate-200"
        role="img"
        aria-label="Rectangular badminton court with net and stickman players showing serve and receive positions"
      >
        <rect x="0" y="0" width="320" height="350" fill="#0F172A" />
        <rect x="20" y="14" width="280" height="322" fill="#15803D" />
        <rect x="20" y="14" width="280" height="322" fill="none" stroke="#FFFFFF" strokeWidth="2" />
        <line x1="41" y1="14" x2="41" y2="336" stroke="#FFFFFF" strokeWidth="2" />
        <line x1="279" y1="14" x2="279" y2="336" stroke="#FFFFFF" strokeWidth="2" />
        <line x1="20" y1="36" x2="300" y2="36" stroke="#FFFFFF" strokeWidth="2" />
        <line x1="20" y1="314" x2="300" y2="314" stroke="#FFFFFF" strokeWidth="2" />
        <line x1="20" y1="142" x2="300" y2="142" stroke="#FFFFFF" strokeWidth="2" />
        <line x1="20" y1="208" x2="300" y2="208" stroke="#FFFFFF" strokeWidth="2" />
        <line x1="160" y1="14" x2="160" y2="142" stroke="#FFFFFF" strokeWidth="2" />
        <line x1="160" y1="208" x2="160" y2="336" stroke="#FFFFFF" strokeWidth="2" />

        <rect x={sBox.x} y={sBox.y} width={sBox.w} height={sBox.h} fill="#0071E3" opacity="0.72" />
        <rect x={rBox.x} y={rBox.y} width={rBox.w} height={rBox.h} fill="#F59E0B" opacity="0.72" />

        <rect x="14" y="170" width="292" height="10" rx="2" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1" />
        <line x1="20" y1="175" x2="300" y2="175" stroke="#94A3B8" strokeWidth="1" strokeDasharray="4 3" />
        <text x="160" y="178" fill="#FFFFFF" fontSize="8" fontWeight="800" textAnchor="middle">
          NET
        </text>

        <line x1={scx} y1={scy} x2={rcx} y2={rcy} stroke="#FFFFFF" strokeWidth="2.2" strokeDasharray="6 5" />

        <text x={scx} y={sBox.y + 15} fill="#FFFFFF" fontSize="10" fontWeight="800" textAnchor="middle">
          SERVE
        </text>
        <text x={rcx} y={rBox.y + 15} fill="#0F172A" fontSize="10" fontWeight="800" textAnchor="middle">
          RECEIVE
        </text>

        <StickFigure x={scx} y={scy + 8} hasRacket fill="#38BDF8" stroke="#FFFFFF" />
        <StickFigure x={rcx} y={rcy + 8} fill="#FDE68A" stroke="#0F172A" />

        {isDoubles && (
          <>
            <StickFigure
              x={pBox.x + pBox.w / 2}
              y={pBox.y + pBox.h / 2 + 8}
              fill="#BAE6FD"
              stroke="#FFFFFF"
            />
            <StickFigure
              x={rpBox.x + rpBox.w / 2}
              y={rpBox.y + rpBox.h / 2 + 8}
              fill="#E2E8F0"
              stroke="#FFFFFF"
            />
          </>
        )}
      </svg>

      <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded bg-[#0071E3] inline-block" />
          Server ({serverSide === 'A' ? sideAName : sideBName})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded bg-[#F59E0B] inline-block" />
          Receiver
        </span>
      </div>
    </div>
  );
}
