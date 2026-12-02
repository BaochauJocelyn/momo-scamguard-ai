import RiskBadge from "./RiskBadge";
import PrimitiveList from "./PrimitiveList";

import type {
  RiskLevel,
  Primitive,
  Evidence,
} from "@/services/api";

type Props = {
  riskLevel: RiskLevel;
  summary: string;
  primitives: Primitive[];
  evidence: Evidence[];
};

export default function ContextReport({
  riskLevel,
  summary,
  primitives,
  evidence,
}: Props) {

  return (

    <div className="space-y-6">

      {/* RISK ASSESSMENT */}

      <div className="rounded-2xl border
        border-slate-200 bg-white p-6">

        <h2 className="mb-4 text-xl font-bold">
          Risk Assessment
        </h2>

        <RiskBadge level={riskLevel} />

        <p className="mt-4 leading-7 text-slate-600">
          {summary || "No summary available."}
        </p>

      </div>

      {/* PRIMITIVES */}

      <div className="rounded-2xl border
        border-slate-200 bg-white p-6">

        <h2 className="mb-4 text-xl font-bold">
          Detected Scam Indicators
        </h2>

        {primitives.length > 0 ? (

          <PrimitiveList
            primitives={primitives}
          />

        ) : (

          <p className="text-slate-500">
            No indicators were returned.
          </p>

        )}

      </div>

      {/* EVIDENCE */}

      <div className="rounded-2xl border
        border-slate-200 bg-white p-6">

        <h2 className="mb-4 text-xl font-bold">
          Evidence
        </h2>

        {evidence.length > 0 ? (

          <div className="space-y-4">

            {evidence.map((item, index) => (

              <div
                key={index}
                className="rounded-xl border
                border-slate-200 p-4"
              >

                <p className="font-medium">
                  "{item.text}"
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  {item.reason}
                </p>

              </div>

            ))}

          </div>

        ) : (

          <p className="text-slate-500">
            No evidence returned.
          </p>

        )}

      </div>

    </div>

  );

}