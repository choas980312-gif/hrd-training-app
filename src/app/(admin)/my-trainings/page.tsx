import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, TRAINING_STATUS_MAP, TRAINING_TYPE_MAP } from "@/lib/utils";
import Link from "next/link";
import { Calendar, MapPin, User } from "lucide-react";

export default async function MyTrainingsPage() {
  const user = await getSession();
  const trainings = await prisma.training.findMany({
    where: { status: { not: "cancelled" } },
    include: { operator: true, _count: { select: { enrollments: true } } },
    orderBy: { startDate: "desc" },
  });

  return (
    <div>
      <Header title="교육 일정" subtitle="등록된 교육 일정을 확인하세요" />
      <div className="p-6 space-y-4">
        {trainings.map((t) => {
          const statusInfo = TRAINING_STATUS_MAP[t.status];
          return (
            <Card key={t.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                      <span className="text-xs text-gray-500">{TRAINING_TYPE_MAP[t.trainingType]}</span>
                    </div>
                    <h3 className="font-semibold text-gray-900">{t.title}</h3>
                    <div className="flex flex-wrap gap-3 mt-2 text-sm text-gray-500">
                      <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{formatDate(t.startDate, "datetime")}</span>
                      {t.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{t.location}</span>}
                    </div>
                  </div>
                  {t.surveyStatus === "open" && (
                    <Link href={`/survey/${t.surveyToken}`}
                      className="flex-shrink-0 rounded-lg bg-blue-600 text-white px-3 py-1.5 text-sm font-medium hover:bg-blue-700">
                      설문 참여
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
