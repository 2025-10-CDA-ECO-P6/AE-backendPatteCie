import { CoreController } from "../core/coreController.js";
import { BadRequestError } from "../core/httpErrors.js";
import { UserService } from "../services/userService.js";

const parseId = (raw) => {
    const id = Number(raw);
    if (!id) throw new BadRequestError("ID invalide");
    return id;
};

export class UserController {
    static getAllUsers = CoreController.handle(async (req, res) => {
        const users = await UserService.listUsers();
        res.json(users);
    });

    static getUserById = CoreController.handle(async (req, res) => {
        const user = await UserService.getUser(parseId(req.params.id));
        res.json(user);
    });

    static createUser = CoreController.handle(async (req, res) => {
        const user = await UserService.createUser(req.body);
        res.status(201).json(user);
    });

    static updateUser = CoreController.handle(async (req, res) => {
        const user = await UserService.updateUser(parseId(req.params.id), req.body);
        res.json(user);
    });

    static deleteUser = CoreController.handle(async (req, res) => {
        await UserService.deleteUser(parseId(req.params.id));
        res.json({ message: "Utilisateur supprimé" });
    });
}
