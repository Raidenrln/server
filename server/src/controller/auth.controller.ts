import type { Request, Response } from "express";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { db } from "../config/db.js";

interface AuthMeUser {
  username: string;
  password: string;
}

interface Player {
  uuid: string;
  name: string;
}

/**
 * Verify a password against the AuthMe $SHA$salt$hash format.
 *
 * AuthMe SHA algorithm:
 *   SHA256(password)
 *   SHA256(firstHash + salt)
 */

const verifyAuthMePassword = (enteredPassword: string, storedRecord: string): boolean => {
  if (typeof enteredPassword !== "string" || typeof storedRecord !== "string") {
    return false;
  }

  const parts = storedRecord.split("$");

  // Expected:
  // $SHA$salt$hash
  if (parts.length !== 4 || parts[1] !== "SHA") {
    return false;
  }

  const salt = parts[2];
  const expectedHash = parts[3];

  if (!salt || !expectedHash) {
    return false;
  }

  // SHA-256 produces exactly 64 hexadecimal characters.
  if (!/^[a-fA-F0-9]{64}$/.test(expectedHash)) {
    return false;
  }

  const firstHash = crypto.createHash("sha256").update(enteredPassword, "utf8").digest("hex");

  const finalHash = crypto
    .createHash("sha256")
    .update(firstHash + salt, "utf8")
    .digest("hex");

  const finalBuffer = Buffer.from(finalHash, "hex");
  const expectedBuffer = Buffer.from(expectedHash, "hex");

  if (finalBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(finalBuffer, expectedBuffer);
};

export const login = async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    /*
     * Validate request body.
     */
    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({
        message: "Username and password are required",
      });
    }

    const trimmedUsername = username.trim();

    /*
     * Validate username.
     */
    if (trimmedUsername.length < 1 || trimmedUsername.length > 16) {
      return res.status(400).json({
        message: "Invalid username",
      });
    }

    /*
     * Validate password.
     */
    if (password.length < 1 || password.length > 128) {
      return res.status(400).json({
        message: "Invalid password",
      });
    }

    /*
     * Validate JWT secret.
     */
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret || jwtSecret.length < 32) {
      console.error("JWT_SECRET is missing or too short.");

      return res.status(500).json({
        message: "Server configuration error",
      });
    }

    /*
     * Find AuthMe account.
     *
     * The ? parameter prevents SQL injection.
     */
    const [rows] = await db.query(
      `
        SELECT username, password
        FROM authme
        WHERE username = ?
        LIMIT 1
      `,
      [trimmedUsername],
    );

    const users = rows as AuthMeUser[];

    /*
     * Don't reveal whether the account exists.
     */
    const user = users[0];

    if (!user) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    /*
     * Verify AuthMe password.
     */
    const validPassword = verifyAuthMePassword(password, user.password);

    if (!validPassword) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    /*
     * Find Minecraft player.
     */
    const [playerRows] = await db.query(
      `
        SELECT uuid, name
        FROM players
        WHERE name = ?
        LIMIT 1
      `,
      [trimmedUsername],
    );

    const players = playerRows as Player[];

    /*
     * This also fixes the TypeScript
     * "Player | undefined" problem.
     */
    const player = players[0];

    if (!player) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    /*
     * Validate player data.
     */
    if (!player.uuid || !player.name) {
      console.error(`Invalid player record for username: ${trimmedUsername}`);

      return res.status(500).json({
        message: "Server configuration error",
      });
    }

    /*
     * Create JWT.
     */
    const token = jwt.sign(
      {
        uuid: player.uuid,
        username: player.name,
      },
      jwtSecret,
      {
        expiresIn: "1d",
      },
    );

    /*
     * Return successful login.
     */
    return res.status(200).json({
      message: "Login successful",
      token,
    });
  } catch (error) {
    /*
     * Log the real error on the server,
     * but don't expose database/internal
     * details to the client.
     */
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed",
    });
  }
};
