import { prisma } from "../prisma.js";
import { CoreController } from "../core/coreController.js";
import { NotFoundError, BadRequestError } from "../core/httpErrors.js";

export class TreatmentController {

    static getAllTreatments = CoreController.handle(async (req, res) => {
        const treatments = await prisma.treatment.findMany({
            select: {
                treatment_id: true,
                name: true,
                date_start: true,
                date_end: true,
                reason: true,
                comments: true,
            },
        });

        res.json(treatments);
    });

    static getTreatmentById = CoreController.handle(async (req, res) => {
        const id = Number(req.params.id);
        if (!id) throw new BadRequestError("ID invalide");

        const treatment = await prisma.treatment.findUnique({
            where: { treatment_id: id },
            include: {
                visit: true,
            },
        });

        if (!treatment) {
            throw new NotFoundError("Traitement introuvable");
        }

        res.json(treatment);
    });

    static createTreatment = CoreController.handle(async (req, res) => {
        const {
            name,
            date_start,
            date_end,
            reason,
            comments,
            visit_id,
        } = req.body;

        if (!name || !date_start || !date_end || !reason || !comments || !visit_id) {
            throw new BadRequestError("Champs obligatoires manquants");
        }

        // Un traitement appartient à une visite : on vérifie qu'elle existe
        const visitId = Number(visit_id);
        const visit = await prisma.visit.findUnique({
            where: { visit_id: visitId },
        });
        if (!visit) throw new BadRequestError("Visite introuvable");

        const treatment = await prisma.treatment.create({
            data: {
                name,
                date_start: new Date(date_start),
                date_end: new Date(date_end),
                reason,
                comments,
                visit_id: visitId,
            },
        });

        res.status(201).json(treatment);
    });

    static updateTreatment = CoreController.handle(async (req, res) => {
        const id = Number(req.params.id);
        if (!id) throw new BadRequestError("ID invalide");

        // Liste blanche : la visite liée et l'identifiant ne sont pas modifiables ici
        const CHAMPS_MODIFIABLES = ["name", "date_start", "date_end", "reason", "comments"];
        const data = {};
        for (const champ of CHAMPS_MODIFIABLES) {
            if (req.body[champ] !== undefined) data[champ] = req.body[champ];
        }

        if (Object.keys(data).length === 0) {
            throw new BadRequestError("Aucun champ modifiable fourni");
        }

        if (data.date_start) data.date_start = new Date(data.date_start);
        if (data.date_end) data.date_end = new Date(data.date_end);

        const treatment = await prisma.treatment.update({
            where: { treatment_id: id },
            data,
        });

        res.json(treatment);
    });

    static deleteTreatment = CoreController.handle(async (req, res) => {
        const id = Number(req.params.id);
        if (!id) throw new BadRequestError("ID invalide");

        await prisma.treatment.delete({
            where: { treatment_id: id },
        });

        res.json({ message: "Traitement supprimé" });
    });
}
