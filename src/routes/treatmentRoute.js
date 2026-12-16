import { Router } from "express";
import { TreatmentController } from "../controllers/treatmentController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireStaff } from "../middleware/roleMiddleware.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Treatments
 *   description: Gestion des traitements, rattachés à une visite (personnel uniquement)
 */

/**
 * @swagger
 * /api/treatments:
 *   get:
 *     summary: Récupérer tous les traitements
 *     tags: [Treatments]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Liste de tous les traitements
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Droits insuffisants (rôle veterinaire ou assistant requis)
 */
router.get("/", authMiddleware, requireStaff, TreatmentController.getAllTreatments);

/**
 * @swagger
 * /api/treatments/{id}:
 *   get:
 *     summary: Récupérer un traitement par ID
 *     description: Inclut la visite à laquelle le traitement est rattaché.
 *     tags: [Treatments]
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
 *         description: Traitement trouvé
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Droits insuffisants (rôle veterinaire ou assistant requis)
 *       404:
 *         description: Traitement non trouvé
 */
router.get("/:id", authMiddleware, requireStaff, TreatmentController.getTreatmentById);

/**
 * @swagger
 * /api/treatments:
 *   post:
 *     summary: Créer un nouveau traitement
 *     description: Le traitement doit être rattaché à une visite existante (visit_id).
 *     tags: [Treatments]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - date_start
 *               - date_end
 *               - reason
 *               - comments
 *               - visit_id
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 50
 *                 example: Antibiotiques
 *               date_start:
 *                 type: string
 *                 format: date
 *                 example: "2025-01-25"
 *               date_end:
 *                 type: string
 *                 format: date
 *                 example: "2025-02-01"
 *               reason:
 *                 type: string
 *                 example: Infection cutanée
 *               comments:
 *                 type: string
 *                 example: Un comprimé par jour
 *               visit_id:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       201:
 *         description: Traitement créé
 *       400:
 *         description: Champs obligatoires manquants ou visite introuvable
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Droits insuffisants (rôle veterinaire ou assistant requis)
 */
router.post("/", authMiddleware, requireStaff, TreatmentController.createTreatment);

/**
 * @swagger
 * /api/treatments/{id}:
 *   put:
 *     summary: Mettre à jour un traitement
 *     description: Seuls name, date_start, date_end, reason et comments sont modifiables. La visite rattachée ne change pas.
 *     tags: [Treatments]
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
 *               name:
 *                 type: string
 *               date_start:
 *                 type: string
 *                 format: date
 *               date_end:
 *                 type: string
 *                 format: date
 *               reason:
 *                 type: string
 *               comments:
 *                 type: string
 *     responses:
 *       200:
 *         description: Traitement mis à jour
 *       400:
 *         description: Aucun champ modifiable fourni
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Droits insuffisants (rôle veterinaire ou assistant requis)
 *       404:
 *         description: Traitement non trouvé
 */
router.put("/:id", authMiddleware, requireStaff, TreatmentController.updateTreatment);

/**
 * @swagger
 * /api/treatments/{id}:
 *   delete:
 *     summary: Supprimer un traitement
 *     tags: [Treatments]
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
 *         description: Traitement supprimé
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Droits insuffisants (rôle veterinaire ou assistant requis)
 *       404:
 *         description: Traitement non trouvé
 */
router.delete("/:id", authMiddleware, requireStaff, TreatmentController.deleteTreatment);

export default router;
