import { prisma } from "../prisma.js";
import { CoreController } from "../core/coreController.js";
import { NotFoundError, BadRequestError } from "../core/httpErrors.js";

// Une visite est liée à un animal ; traitements et vaccins sont liés à la visite
const INCLUDE_VISITE = {
  animal: true,
  treatments: true,
  vaccines: true,
};

export class VisitController {
  // Récupérer toutes les visites
  static getAllVisits = CoreController.handle(async (req, res) => {
    const visits = await prisma.visit.findMany({
      include: INCLUDE_VISITE,
    });

    res.json(visits);
  });

  // Récupérer une visite par ID
  static getVisitById = CoreController.handle(async (req, res) => {
    const id = Number(req.params.id);
    if (!id) throw new BadRequestError("ID invalide");

    const visit = await prisma.visit.findUnique({
      where: { visit_id: id },
      include: INCLUDE_VISITE,
    });

    if (!visit) throw new NotFoundError("Visite introuvable");
    res.json(visit);
  });

  // Créer une visite
  static createVisit = CoreController.handle(async (req, res) => {
    const { date, reason, comments, diagnosis, animal_id } = req.body;

    // Vérifie les champs obligatoires
    if (!date || !reason || !comments || !animal_id) {
      throw new BadRequestError("Champs obligatoires manquants");
    }

    // Vérifie que l'animal existe
    const animal = await prisma.animal.findUnique({
      where: { animal_id },
    });
    if (!animal) throw new BadRequestError("Animal introuvable");

    // Crée la visite
    const visit = await prisma.visit.create({
      data: {
        date: new Date(date),
        reason,
        comments,
        diagnosis: diagnosis ?? null,
        animal_id,
      },
      include: INCLUDE_VISITE,
    });

    res.status(201).json(visit);
  });

  // Mettre à jour une visite
  static updateVisit = CoreController.handle(async (req, res) => {
    const id = Number(req.params.id);
    if (!id) throw new BadRequestError("ID invalide");

    const { date, reason, comments, diagnosis } = req.body;

    const visit = await prisma.visit.update({
      where: { visit_id: id },
      data: {
        date: date ? new Date(date) : undefined,
        reason,
        comments,
        diagnosis,
      },
      include: INCLUDE_VISITE,
    });

    res.json(visit);
  });

  // Supprimer une visite
  static deleteVisit = CoreController.handle(async (req, res) => {
    const id = Number(req.params.id);
    if (!id) throw new BadRequestError("ID invalide");

    await prisma.visit.delete({ where: { visit_id: id } });

    res.json({ message: "Visite supprimée" });
  });
}
