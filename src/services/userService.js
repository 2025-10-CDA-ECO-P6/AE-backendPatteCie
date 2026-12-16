import bcrypt from "bcryptjs";
import { UserRepository } from "../repositories/userRepository.js";
import { NotFoundError, BadRequestError } from "../core/httpErrors.js";

const withoutPassword = ({ password, ...safeUser }) => safeUser;

const MODIFIABLE_FIELDS = ["name", "first_name", "email", "phone", "address", "password"];

export const UserService = {
    listUsers() {
        return UserRepository.findAll();
    },

    async getUser(id) {
        const user = await UserRepository.findById(id);
        if (!user) throw new NotFoundError("Utilisateur introuvable");
        return withoutPassword(user);
    },

    async createUser({ name, first_name, email, password, role, phone, address }) {
        if (!name || !first_name || !email || !password || !role) {
            throw new BadRequestError("Champs obligatoires manquants");
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await UserRepository.upsertByEmail(email, {
            name,
            first_name,
            email,
            password: hashedPassword,
            role,
            phone: phone ?? null,
            address: address ?? null,
        });

        return withoutPassword(user);
    },

    // Liste blanche : identifiant, date de création et rôle ne sont jamais modifiables ici.
    async updateUser(id, data = {}) {
        const payload = Object.fromEntries(
            Object.entries(data).filter(([key]) => MODIFIABLE_FIELDS.includes(key))
        );

        if (Object.keys(payload).length === 0) {
            throw new BadRequestError("Aucun champ modifiable fourni");
        }

        if (payload.password) {
            payload.password = await bcrypt.hash(payload.password, 10);
        }

        const user = await UserRepository.update(id, payload);
        return withoutPassword(user);
    },

    async deleteUser(id) {
        await UserRepository.delete(id);
    },
};
