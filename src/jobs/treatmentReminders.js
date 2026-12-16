import dotenv from "dotenv";
import { pathToFileURL } from "node:url";
import { prisma } from "../prisma.js";

dotenv.config();

// Traitements dont la date de fin tombe dans les `days` prochains jours.
export function findTreatmentsEndingSoon(days = 7, now = new Date()) {
    const limit = new Date(now);
    limit.setDate(limit.getDate() + days);

    return prisma.treatment.findMany({
        where: {
            date_end: { gte: now, lte: limit },
        },
        include: {
            visit: {
                include: {
                    animal: {
                        include: {
                            owner: { select: { first_name: true, name: true, email: true } },
                        },
                    },
                },
            },
        },
        orderBy: { date_end: "asc" },
    });
}

// Affiche un rappel par traitement qui se termine bientôt (sortie console).
export async function runTreatmentReminders(days = 7) {
    const treatments = await findTreatmentsEndingSoon(days);

    for (const treatment of treatments) {
        const { animal } = treatment.visit;
        const owner = animal.owner;
        const endDate = treatment.date_end.toLocaleDateString("fr-FR");
        console.log(
            `Rappel : fin du traitement « ${treatment.name} » pour ${animal.name} le ${endDate} ` +
            `(propriétaire : ${owner.first_name} ${owner.name}, ${owner.email})`
        );
    }

    return treatments.length;
}

// Exécution directe : `npm run jobs:rappels`
const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
    runTreatmentReminders()
        .then((count) => console.log(`${count} rappel(s) généré(s).`))
        .catch((err) => {
            console.error(err);
            process.exitCode = 1;
        })
        .finally(() => prisma.$disconnect());
}
