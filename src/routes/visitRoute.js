import express from "express";
import { VisitController } from "../controllers/visitController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireStaff } from "../middleware/roleMiddleware.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Visits
 *   description: Gestion des visites vétérinaires (personnel uniquement)
 */

/**
 * @swagger
 * /api/visits:
 *   get:
 *     summary: Récupérer toutes les visites
 *     description: Inclut l'animal, les traitements et les vaccins de chaque visite. Rôles veterinaire et assistant uniquement.
 *     tags: [Visits]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Liste des visites
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Droits insuffisants (rôle veterinaire ou assistant requis)
 */
router.get("/", authMiddleware, requireStaff, VisitController.getAllVisits);

/**
 * @swagger
 * /api/visits/{id}:
 *   get:
 *     summary: Récupérer une visite par ID
 *     tags: [Visits]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Visite trouvée (avec animal, traitements et vaccins)
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Droits insuffisants (rôle veterinaire ou assistant requis)
 *       404:
 *         description: Visite non trouvée
 */
router.get("/:id", authMiddleware, requireStaff, VisitController.getVisitById);

/**
 * @swagger
 * /api/visits:
 *   post:
 *     summary: Créer une nouvelle visite
 *     description: Une visite est rattachée à un animal. Les traitements se créent ensuite via /api/treatments avec leur visit_id.
 *     tags: [Visits]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - date
 *               - reason
 *               - comments
 *               - animal_id
 *             properties:
 *               date:
 *                 type: string
 *                 format: date-time
 *                 example: "2025-01-25T14:30:00Z"
 *               reason:
 *                 type: string
 *                 maxLength: 200
 *                 example: Vaccination annuelle
 *               comments:
 *                 type: string
 *                 example: Animal en bonne santé
 *               diagnosis:
 *                 type: string
 *                 nullable: true
 *                 example: RAS
 *               animal_id:
 *                 type: integer
 *                 example: 3
 *     responses:
 *       201:
 *         description: Visite créée
 *       400:
 *         description: Champs obligatoires manquants ou animal introuvable
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Droits insuffisants (rôle veterinaire ou assistant requis)
 */
router.post("/", authMiddleware, requireStaff, VisitController.createVisit);

/**
 * @swagger
 * /api/visits/{id}:
 *   put:
 *     summary: Mettre à jour une visite
 *     description: Seuls date, reason, comments et diagnosis sont modifiables. L'animal rattaché ne change pas.
 *     tags: [Visits]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               date:
 *                 type: string
 *                 format: date-time
 *               reason:
 *                 type: string
 *               comments:
 *                 type: string
 *               diagnosis:
 *                 type: string
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Visite mise à jour
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Droits insuffisants (rôle veterinaire ou assistant requis)
 *       404:
 *         description: Visite non trouvée
 */
router.put("/:id", authMiddleware, requireStaff, VisitController.updateVisit);

/**
 * @swagger
 * /api/visits/{id}:
 *   delete:
 *     summary: Supprimer une visite
 *     description: Supprime aussi les traitements et vaccins liés (cascade).
 *     tags: [Visits]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Visite supprimée
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Droits insuffisants (rôle veterinaire ou assistant requis)
 *       404:
 *         description: Visite non trouvée
 */
router.delete("/:id", authMiddleware, requireStaff, VisitController.deleteVisit);

export default router;
