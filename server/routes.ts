import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, getSession } from "./replitAuth";
import { 
  insertCompanySchema, insertApplicationSchema, insertIncomeProjectionSchema, 
  insertDocumentSchema, insertGoalSchema, insertAchievementSchema,
  type ApplicationStatus
} from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcrypt";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage_multer = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage_multer,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: function (req, file, cb) {
    // Accept common document formats
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'image/jpeg',
      'image/png',
      'image/gif'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOC, DOCX, TXT, and image files are allowed.'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Replit Auth before other routes
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      // Warm cache on user authentication for better initial performance
      try {
        await storage.getDashboardStats(userId);
        await storage.getAnalyticsData(userId, '6months'); // Provide required timeRange
      } catch (warmingError) {
        // Cache warming failure shouldn't block authentication
        console.log('Cache warming failed (non-critical):', warmingError);
      }
      
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Companies routes - protected
  app.get("/api/companies", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).user.claims.sub;
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100); // Max 100 per page
      const offset = parseInt(req.query.offset as string) || 0;
      const search = req.query.search as string || "";
      const tier = req.query.tier as string || "all";
      
      const companies = await storage.getUserCompanies(userId, limit, offset, search, tier);
      res.json({
        data: companies,
        pagination: {
          limit,
          offset,
          hasMore: companies.length === limit
        }
      });
    } catch (error) {
      console.error("Error fetching companies:", error);
      res.status(500).json({ message: "Failed to fetch companies" });
    }
  });

  app.post("/api/companies", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).user.claims.sub; // Get authenticated user ID
      const validatedData = insertCompanySchema.parse({
        ...req.body,
        userId // Force userId from authentication context - SECURITY FIX
      });
      const company = await storage.createCompany(validatedData);
      res.status(201).json(company);
    } catch (error) {
      console.error("Error creating company:", error);
      res.status(400).json({ message: "Invalid company data" });
    }
  });

  app.put("/api/companies/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.claims.sub;
      
      // Strip userId from request body and validate - SECURITY FIX
      const { userId: _, ...requestBody } = req.body;
      const validatedData = insertCompanySchema.partial().parse(requestBody);
      
      const company = await storage.updateCompany(id, userId, validatedData);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json(company);
    } catch (error) {
      console.error("Error updating company:", error);
      res.status(400).json({ message: "Invalid company data" });
    }
  });

  app.delete("/api/companies/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.claims.sub;
      const success = await storage.deleteCompany(id, userId);
      if (!success) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting company:", error);
      res.status(500).json({ message: "Failed to delete company" });
    }
  });

  // Applications routes - protected
  app.get("/api/applications", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).user.claims.sub;
      const { status } = req.query;
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100); // Max 100 per page
      const offset = parseInt(req.query.offset as string) || 0;
      
      let applications;
      if (status && typeof status === 'string') {
        applications = await storage.getApplicationsByStatus(userId, status as ApplicationStatus, limit, offset);
      } else {
        applications = await storage.getUserApplications(userId, limit, offset);
      }
      
      res.json({
        data: applications,
        pagination: {
          limit,
          offset,
          hasMore: applications.length === limit
        }
      });
    } catch (error) {
      console.error("Error fetching applications:", error);
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  });

  app.post("/api/applications", isAuthenticated, async (req, res) => {
    try {
      // Convert ISO date strings to Date objects
      const processedData = {
        ...req.body,
        userId: (req as any).user.claims.sub, // Authenticated user ID
        applicationDate: req.body.applicationDate ? new Date(req.body.applicationDate) : null,
        followUpDate: req.body.followUpDate ? new Date(req.body.followUpDate) : null,
        interviewDate: req.body.interviewDate ? new Date(req.body.interviewDate) : null,
        decisionDate: req.body.decisionDate ? new Date(req.body.decisionDate) : null,
      };
      
      const validatedData = insertApplicationSchema.parse(processedData);
      const application = await storage.createApplication(validatedData);
      res.status(201).json(application);
    } catch (error) {
      console.error("Error creating application:", error);
      res.status(400).json({ message: "Invalid application data" });
    }
  });

  app.put("/api/applications/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Convert ISO date strings to Date objects for update
      const processedData = { ...req.body };
      if (req.body.applicationDate) processedData.applicationDate = new Date(req.body.applicationDate);
      if (req.body.followUpDate) processedData.followUpDate = new Date(req.body.followUpDate);
      if (req.body.interviewDate) processedData.interviewDate = new Date(req.body.interviewDate);
      if (req.body.decisionDate) processedData.decisionDate = new Date(req.body.decisionDate);
      
      const validatedData = insertApplicationSchema.partial().parse(processedData);
      const application = await storage.updateApplication(id, validatedData);
      if (!application) {
        return res.status(404).json({ message: "Application not found" });
      }
      res.json(application);
    } catch (error) {
      console.error("Error updating application:", error);
      res.status(400).json({ message: "Invalid application data" });
    }
  });

  app.delete("/api/applications/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteApplication(id);
      if (!success) {
        return res.status(404).json({ message: "Application not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting application:", error);
      res.status(500).json({ message: "Failed to delete application" });
    }
  });

  // Income projections routes - protected
  app.get("/api/income-projections", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).user.claims.sub; // Authenticated user ID
      const projections = await storage.getUserIncomeProjections(userId);
      res.json(projections);
    } catch (error) {
      console.error("Error fetching income projections:", error);
      res.status(500).json({ message: "Failed to fetch income projections" });
    }
  });

  app.post("/api/income-projections", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertIncomeProjectionSchema.parse({
        ...req.body,
        userId: (req as any).user.claims.sub // Authenticated user ID
      });
      
      // Calculate income based on inputs
      const weeklyIncome = parseFloat(validatedData.hourlyRate) * validatedData.hoursPerWeek;
      const monthlyIncome = weeklyIncome * 4.33; // Average weeks per month
      const annualIncome = monthlyIncome * 12;
      
      // Apply commission if provided
      const commissionRate = parseFloat(validatedData.commissionRate || '0');
      const finalMonthlyIncome = monthlyIncome * (1 - commissionRate / 100);
      const finalAnnualIncome = annualIncome * (1 - commissionRate / 100);
      
      const projectionData = {
        ...validatedData,
        calculatedMonthlyIncome: finalMonthlyIncome.toString(),
        calculatedAnnualIncome: finalAnnualIncome.toString(),
      };
      
      const projection = await storage.createIncomeProjection(projectionData);
      res.status(201).json(projection);
    } catch (error) {
      console.error("Error creating income projection:", error);
      res.status(400).json({ message: "Invalid projection data" });
    }
  });

  // Dashboard stats route
  app.get("/api/dashboard/stats", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).user.claims.sub; // Authenticated user ID
      const stats = await storage.getDashboardStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Analytics data route
  app.get("/api/analytics", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).user.claims.sub; // Authenticated user ID
      const timeRange = (req.query.timeRange as string) || '6months';
      const analyticsData = await storage.getAnalyticsData(userId, timeRange);
      res.json(analyticsData);
    } catch (error) {
      console.error("Error fetching analytics data:", error);
      res.status(500).json({ message: "Failed to fetch analytics data" });
    }
  });

  // Documents routes - protected
  app.get("/api/documents", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).user.claims.sub; // Authenticated user ID
      const documents = await storage.getUserDocuments(userId);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ message: "Failed to fetch documents" });
    }
  });

  app.post("/api/documents", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { name, type } = req.body;
      
      if (!name || !type) {
        return res.status(400).json({ message: "Name and type are required" });
      }

      const validatedData = insertDocumentSchema.parse({
        name,
        type,
        filePath: `uploads/${req.file.filename}`,
        fileSize: req.file.size,
        userId: (req as any).user.claims.sub // Authenticated user ID
      });
      
      const document = await storage.createDocument(validatedData);
      res.status(201).json(document);
    } catch (error) {
      console.error("Error creating document:", error);
      
      // Clean up uploaded file if database save fails
      if (req.file) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (unlinkError) {
          console.error("Error cleaning up file:", unlinkError);
        }
      }
      
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: "File too large. Maximum size is 10MB." });
        }
        return res.status(400).json({ message: error.message });
      }
      
      res.status(400).json({ message: "Invalid document data" });
    }
  });

  app.delete("/api/documents/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Get document first to clean up file
      const documents = await storage.getUserDocuments("default-user-id");
      const document = documents.find(doc => doc.id === id);
      
      const success = await storage.deleteDocument(id);
      if (!success) {
        return res.status(404).json({ message: "Document not found" });
      }
      
      // Clean up physical file with normalized path
      if (document && document.filePath) {
        try {
          // Normalize path by removing leading slashes
          const normalizedPath = document.filePath.replace(/^\/+/, '');
          const fullPath = path.join(process.cwd(), normalizedPath);
          
          // Security: Ensure the resolved path is within the uploads directory
          const uploadsDir = path.join(process.cwd(), 'uploads');
          if (!fullPath.startsWith(uploadsDir)) {
            console.error("Attempted path traversal:", fullPath);
            return res.status(400).json({ message: "Invalid file path" });
          }
          
          if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
            console.log("Deleted file:", fullPath);
          }
        } catch (fileError) {
          console.error("Error deleting file:", fileError);
        }
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ message: "Failed to delete document" });
    }
  });

  // Download route for serving uploaded files
  app.get("/api/documents/:id/download", async (req, res) => {
    try {
      const { id } = req.params;
      const documents = await storage.getUserDocuments("default-user-id");
      const document = documents.find(doc => doc.id === id);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }
      
      // Normalize path by removing leading slashes
      const normalizedPath = document.filePath.replace(/^\/+/, '');
      const fullPath = path.join(process.cwd(), normalizedPath);
      
      // Security: Ensure the resolved path is within the uploads directory
      const uploadsDir = path.join(process.cwd(), 'uploads');
      if (!fullPath.startsWith(uploadsDir)) {
        console.error("Attempted path traversal:", fullPath);
        return res.status(400).json({ message: "Invalid file path" });
      }
      
      if (!fs.existsSync(fullPath)) {
        return res.status(404).json({ message: "File not found on disk" });
      }
      
      // Set appropriate headers for file download
      res.setHeader('Content-Disposition', `attachment; filename="${document.name}"`);
      res.setHeader('Content-Type', 'application/octet-stream');
      
      // Stream the file
      const fileStream = fs.createReadStream(fullPath);
      fileStream.pipe(res);
    } catch (error) {
      console.error("Error downloading document:", error);
      res.status(500).json({ message: "Failed to download document" });
    }
  });

  // Goals routes - protected
  app.get("/api/goals", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).user.claims.sub; // Authenticated user ID
      const { withProgress } = req.query;
      
      let goals;
      if (withProgress === 'true') {
        goals = await storage.getUserGoalsWithProgress(userId);
      } else {
        goals = await storage.getUserGoals(userId);
      }
      res.json(goals);
    } catch (error) {
      console.error("Error fetching goals:", error);
      res.status(500).json({ message: "Failed to fetch goals" });
    }
  });

  app.post("/api/goals", isAuthenticated, async (req, res) => {
    try {
      // Convert ISO date strings to Date objects
      const processedData = {
        ...req.body,
        userId: (req as any).user.claims.sub, // Authenticated user ID
        startDate: req.body.startDate ? new Date(req.body.startDate) : new Date(),
        endDate: req.body.endDate ? new Date(req.body.endDate) : new Date(),
      };
      
      const validatedData = insertGoalSchema.parse(processedData);
      const goal = await storage.createGoal(validatedData);
      res.status(201).json(goal);
    } catch (error) {
      console.error("Error creating goal:", error);
      res.status(400).json({ message: "Invalid goal data" });
    }
  });

  app.put("/api/goals/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Convert ISO date strings to Date objects for update
      const processedData = { ...req.body };
      if (req.body.startDate) processedData.startDate = new Date(req.body.startDate);
      if (req.body.endDate) processedData.endDate = new Date(req.body.endDate);
      
      const validatedData = insertGoalSchema.partial().parse(processedData);
      const goal = await storage.updateGoal(id, validatedData);
      if (!goal) {
        return res.status(404).json({ message: "Goal not found" });
      }
      res.json(goal);
    } catch (error) {
      console.error("Error updating goal:", error);
      res.status(400).json({ message: "Invalid goal data" });
    }
  });

  app.delete("/api/goals/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteGoal(id);
      if (!success) {
        return res.status(404).json({ message: "Goal not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting goal:", error);
      res.status(500).json({ message: "Failed to delete goal" });
    }
  });

  app.patch("/api/goals/:id/progress", async (req, res) => {
    try {
      const { id } = req.params;
      const { incrementBy, triggerEvent, eventId } = req.body;
      
      if (typeof incrementBy !== 'number') {
        return res.status(400).json({ message: "incrementBy must be a number" });
      }
      
      await storage.updateGoalProgress(id, incrementBy, triggerEvent, eventId);
      res.status(200).json({ message: "Goal progress updated successfully" });
    } catch (error) {
      console.error("Error updating goal progress:", error);
      res.status(400).json({ message: "Failed to update goal progress" });
    }
  });

  // Achievements routes - protected
  app.get("/api/achievements", isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).user.claims.sub; // Authenticated user ID
      const achievements = await storage.getUserAchievements(userId);
      res.json(achievements);
    } catch (error) {
      console.error("Error fetching achievements:", error);
      res.status(500).json({ message: "Failed to fetch achievements" });
    }
  });

  app.post("/api/achievements", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertAchievementSchema.parse({
        ...req.body,
        userId: (req as any).user.claims.sub // Authenticated user ID
      });
      
      const achievement = await storage.createAchievement(validatedData);
      res.status(201).json(achievement);
    } catch (error) {
      console.error("Error creating achievement:", error);
      res.status(400).json({ message: "Invalid achievement data" });
    }
  });

  // Seed initial companies data
  app.post("/api/seed-companies", async (req, res) => {
    try {
      // First ensure default user exists
      try {
        // Check if default user already exists
        const existingUser = await storage.getUser("default-user-id");
        if (!existingUser) {
          const hashedPassword = await bcrypt.hash("demo123", 10); // Proper bcrypt hash for demo password
          await storage.createUser({
            username: "demo_user",
            password: hashedPassword,
            email: "demo@example.com",
            fullName: "Demo User"
          });
          console.log("Default user created successfully");
        } else {
          console.log("Default user already exists");
        }
      } catch (error) {
        console.error("Error creating default user:", error);
        // Continue with companies even if user creation fails
      }

      const seedCompanies = [
        {
          name: "AmazingTalker",
          payRangeMin: "25",
          payRangeMax: "45",
          targetStudents: ["Chinese", "Asian", "Global"],
          teachingFormat: "1-on-1",
          requirements: "Self-set rates, heavy Asian market focus",
          applicationUrl: "https://amazingtalker.com/teachers",
          commissionRate: "0",
          peakHours: "8:00-22:00 UTC+8",
          pros: ["High pay rates", "Flexible scheduling", "Large student base"],
          cons: ["Competitive market", "Need marketing skills"],
          priorityScore: "9.5",
          tier: 1
        },
        {
          name: "Preply",
          payRangeMin: "15",
          payRangeMax: "50",
          targetStudents: ["Global", "Asian"],
          teachingFormat: "1-on-1",
          requirements: "Global platform with Asian user base",
          applicationUrl: "https://preply.com/en/teach",
          commissionRate: "18",
          peakHours: "Various timezones",
          pros: ["Global reach", "Good support", "Established platform"],
          cons: ["High commission", "Competitive"],
          priorityScore: "9.0",
          tier: 1
        },
        {
          name: "Cafetalk",
          payRangeMin: "15",
          payRangeMax: "50",
          targetStudents: ["Japanese", "Asian"],
          teachingFormat: "1-on-1",
          requirements: "150K Asian students, lesson-based system",
          applicationUrl: "https://cafetalk.com/tutors",
          commissionRate: "40",
          peakHours: "9:00-23:00 JST",
          pros: ["Large Asian market", "Flexible lessons", "Good pay"],
          cons: ["High commission", "Japanese interface"],
          priorityScore: "8.5",
          tier: 1
        },
        {
          name: "Skooli",
          payRangeMin: "25",
          payRangeMax: "25",
          targetStudents: ["North American"],
          teachingFormat: "1-on-1",
          requirements: "Flat $25/hour rate",
          applicationUrl: "https://www.skooli.com/online-tutoring-jobs",
          commissionRate: "0",
          peakHours: "16:00-22:00 EST",
          pros: ["Guaranteed rate", "North American market"],
          cons: ["Limited flexibility", "Specific requirements"],
          priorityScore: "8.0",
          tier: 1
        },
        {
          name: "iTalki",
          payRangeMin: "15",
          payRangeMax: "35",
          targetStudents: ["Global", "Chinese"],
          teachingFormat: "1-on-1",
          requirements: "Self-set rates, established platform",
          applicationUrl: "https://www.italki.com/teachers",
          commissionRate: "15",
          peakHours: "Various",
          pros: ["Established platform", "Global reach", "Lower commission"],
          cons: ["Competitive", "Need to build reputation"],
          priorityScore: "8.0",
          tier: 2
        },
        {
          name: "NorthStar American School",
          payRangeMin: "20",
          payRangeMax: "25",
          targetStudents: ["Vietnamese"],
          teachingFormat: "1-on-1, Small Groups",
          requirements: "Vietnamese student focus, structured curriculum",
          applicationUrl: "https://northstaramericanschool.com",
          commissionRate: "0",
          peakHours: "19:00-22:00 ICT",
          pros: ["Good pay", "Structured", "Vietnamese market"],
          cons: ["Limited market", "Specific curriculum"],
          priorityScore: "7.5",
          tier: 2
        }
      ];

      for (const companyData of seedCompanies) {
        try {
          await storage.createCompany(companyData);
        } catch (error) {
          // Company might already exist, continue with others
          console.log(`Company ${companyData.name} may already exist`);
        }
      }

      res.json({ message: "Seed data created successfully" });
    } catch (error) {
      console.error("Error seeding companies:", error);
      res.status(500).json({ message: "Failed to seed companies" });
    }
  });

  const httpServer = createServer(app);
  
  // Setup WebSocket server for real-time updates with secure authentication
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws',
    verifyClient: (info, cb) => {
      // Properly validate session before WebSocket upgrade
      const sessionMiddleware = getSession();
      
      // Create mock response for session parsing
      const mockRes = {
        cookie: () => {},
        setHeader: () => {},
        getHeader: () => null,
        status: () => mockRes,
        json: () => mockRes,
        end: () => {},
      };
      
      try {
        sessionMiddleware(info.req as any, mockRes as any, (err) => {
          if (err) {
            console.log('WebSocket auth failed - session middleware error:', err);
            return cb(false, 401, 'Authentication failed');
          }
          
          const session = (info.req as any).session;
          if (!session || !session.passport || !session.passport.user) {
            console.log('WebSocket auth failed - no valid session');
            return cb(false, 401, 'Authentication required');
          }
          
          const user = session.passport.user;
          if (!user || !user.claims || !user.claims.sub) {
            console.log('WebSocket auth failed - invalid user claims');
            return cb(false, 401, 'Invalid session data');
          }
          
          // Store user ID in the request for later use
          (info.req as any).userId = user.claims.sub;
          console.log(`WebSocket pre-auth verified for user: ${user.claims.sub}`);
          return cb(true);
        });
      } catch (error) {
        console.log('WebSocket auth failed - middleware exception:', error);
        return cb(false, 500, 'Authentication error');
      }
    }
  });
  
  // Store connected clients with their user IDs
  const clients = new Map<string, Set<WebSocket>>();
  
  wss.on('connection', (ws: WebSocket, req) => {
    // User is already authenticated via verifyClient
    const userId = (req as any).userId;
    console.log(`WebSocket client connected and authenticated for user: ${userId}`);
    
    // Add client to user's connection set
    if (!clients.has(userId)) {
      clients.set(userId, new Set());
    }
    clients.get(userId)!.add(ws);
    
    // Send confirmation
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ 
        type: 'auth_success',
        userId: userId 
      }));
    }
    
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        // Handle other message types here if needed in the future
        console.log('WebSocket message received:', data.type);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });
    
    ws.on('close', () => {
      if (userId && clients.has(userId)) {
        clients.get(userId)!.delete(ws);
        if (clients.get(userId)!.size === 0) {
          clients.delete(userId);
        }
      }
      console.log(`WebSocket client disconnected for user: ${userId}`);
    });
    
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });
  
  // Export broadcast function for use in other modules
  global.broadcastToUser = (userId: string, data: any) => {
    if (clients.has(userId)) {
      const userClients = clients.get(userId)!;
      const message = JSON.stringify(data);
      
      userClients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      });
    }
  };
  
  return httpServer;
}
