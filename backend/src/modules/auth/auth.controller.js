const prisma = require('../../config/database.js');
const env = require('../../config/env.js');
const { AppError } = require('../../middleware/errorHandler.js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const generateToken = (id, role) => {
    return jwt.sign({ id, role }, env.JWT_SECRET, {
        expiresIn: env.JWT_EXPIRES_IN
    });
};

exports.register = async (req, res, next) => {
    try {
        const { name, email, phone, password, role, company_name } = req.body;

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            throw new AppError('Email already in use', 409);
        }

        const password_hash = await bcrypt.hash(password, 10);

        const result = await prisma.$transaction(async (prismaClient) => {
            const user = await prismaClient.user.create({
                data: {
                    name,
                    email,
                    phone,
                    password_hash,
                    role,
                    status: 'ACTIVE'
                }
            });

            if (role === 'BUYER') {
                await prismaClient.buyerProfile.create({
                    data: {
                        user_id: user.id,
                        company_name
                    }
                });
            } else if (role === 'SUPPLIER') {
                await prismaClient.supplier.create({
                    data: {
                        user_id: user.id,
                        company_name,
                        email: user.email
                    }
                });
            }

            return user;
        });

        const token = generateToken(result.id, result.role);

        res.status(201).json({
            success: true,
            token,
            user: {
                id: result.id,
                name: result.name,
                email: result.email,
                role: result.role
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            throw new AppError('Invalid email or password', 401);
        }

        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) {
            throw new AppError('Invalid email or password', 401);
        }

        if (user.status !== 'ACTIVE') {
            throw new AppError('Account is not active', 403);
        }

        const token = generateToken(user.id, user.role);

        res.status(200).json({
            success: true,
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.getMe = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                buyerProfile: true, // Requires these relations defined in Prisma schema
                supplier: true
            }
        });

        if (!user) {
            throw new AppError('User not found', 404);
        }

        const { password_hash, ...userData } = user;

        res.status(200).json({
            success: true,
            user: userData
        });
    } catch (error) {
        next(error);
    }
};

exports.updatePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user.id;

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            throw new AppError('User not found', 404);
        }

        const isPasswordValid = await bcrypt.compare(currentPassword, user.password_hash);
        if (!isPasswordValid) {
            throw new AppError('Invalid current password', 401);
        }

        const password_hash = await bcrypt.hash(newPassword, 10);

        await prisma.user.update({
            where: { id: userId },
            data: { password_hash }
        });

        res.status(200).json({
            success: true,
            message: 'Password updated successfully'
        });
    } catch (error) {
        next(error);
    }
};
