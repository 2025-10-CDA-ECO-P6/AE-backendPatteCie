import bcrypt from "bcryptjs";
import { prisma } from "../prisma.js";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

export const registerUser = async (req, res) => {
  try {
    const {
      name,
      first_name,
      email,
      password,
      phone,
      address,
    } = req.body;

    // 1️⃣ Validation minimale
    // Le rôle n'est pas lu depuis la requête : une inscription publique crée toujours un client.
    // Seul le personnel peut créer un autre rôle (POST /api/users).
    if (!name || !first_name || !email || !password) {
      return res.status(400).json({
        message: "Champs obligatoires manquants",
      });
    }

    // Vérification email unique
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Un utilisateur avec cet email existe déjà",
      });
    }

    // Hash du mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);

    // Création utilisateur
    const user = await prisma.user.create({
      data: {
        name,
        first_name,
        email,
        password: hashedPassword,
        role: "client",
        phone: phone ?? null,
        address: address ?? null,
      },
    });

    // Réponse sans le mot de passe
    const { password: _, ...userWithoutPassword } = user;

    return res.status(201).json({
      message: "Utilisateur créé avec succès",
      user: userWithoutPassword,
    });

  } catch (error) {
    // Conflit unique Prisma
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Un utilisateur avec cet email existe déjà",
      });
    }

    console.error(error);

    return res.status(500).json({
      message: "Erreur serveur",
    });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email et mot de passe requis" });
    }

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({ message: "Identifiants invalides" });
    }

    // Vérifier le mot de passe
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Identifiants invalides" });
    }

    // Générer le token JWT
    const token = jwt.sign(
      {
        user_id: user.user_id,
        email: user.email,
        role: user.role, // optionnel si tu as des rôles
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d", // durée au choix
      }
    );


    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "none",
      secure: true,
      maxAge: 24 * 60 * 60 * 1000, 
    });

    const { password: _, ...userWithoutPassword } = user;

    return res.status(200).json({
      message: "Connexion réussie",
      user: userWithoutPassword,
      token,
    });

  } catch (err) {
    console.error("Error in loginUser:", err);
    return res.status(500).json({ message: "Erreur serveur interne" });
  }
};

export const logoutUser = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "none",
    secure: true,
  });

  return res.status(200).json({ message: "Déconnexion réussie" });
};

// controllers/authController.js
export const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { user_id: req.user.user_id },
      select: {
        user_id: true,
        name: true,
        first_name: true,
        email: true,
        role: true,
        phone: true,
        address: true,
      },
    });

    if (!user) {
      return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    res.status(200).json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};
