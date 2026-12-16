import { prisma } from "../prisma.js";

export const UserRepository = {
    findAll() {
        return prisma.user.findMany({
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
    },

    findById(id) {
        return prisma.user.findUnique({ where: { user_id: id } });
    },

    upsertByEmail(email, data) {
        return prisma.user.upsert({
            where: { email },
            update: {},
            create: data,
        });
    },

    update(id, data) {
        return prisma.user.update({ where: { user_id: id }, data });
    },

    delete(id) {
        return prisma.user.delete({ where: { user_id: id } });
    },
};
