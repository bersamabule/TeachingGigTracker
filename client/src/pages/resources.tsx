import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { 
  Upload, FileText, Download, Trash2, Plus, Search, 
  File, Image, Video, BookOpen, Award, Link as LinkIcon,
  ExternalLink, Star, Clock, Users, MessageCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

const documentTypes = [
  { id: "resume", label: "Resume", icon: FileText, color: "bg-blue-100 text-blue-600" },
  { id: "certificate", label: "Certificate", icon: Award, color: "bg-green-100 text-green-600" },
  { id: "teaching_sample", label: "Teaching Sample", icon: Video, color: "bg-purple-100 text-purple-600" },
  { id: "cover_letter", label: "Cover Letter", icon: FileText, color: "bg-orange-100 text-orange-600" },
];

const templateLibrary = [
  {
    id: 1,
    title: "ESL Teacher Cover Letter",
    type: "cover_letter",
    description: "Professional cover letter template for ESL teaching positions",
    content: `Dear Hiring Manager,

I am writing to express my strong interest in the ESL teaching position at [Company Name]. With [X] years of experience teaching English to [specific student demographic], I am confident in my ability to contribute effectively to your team.

Key qualifications:
• [X] years of ESL teaching experience
• Specialized in [age group/market, e.g., Chinese middle school students]
• Proficient in [relevant skills, e.g., conversation practice, test preparation]
• [Relevant certifications, e.g., TEFL, TESOL]

I am particularly drawn to [Company Name] because of [specific reason related to company]. My experience with [specific teaching methods/technologies] aligns well with your requirements.

Thank you for considering my application. I look forward to the opportunity to discuss how my skills and passion for teaching can benefit your students.

Sincerely,
[Your Name]`,
    tags: ["professional", "ESL", "formal"]
  },
  {
    id: 2,
    title: "Chinese Market Application",
    type: "cover_letter",
    description: "Tailored for companies focusing on Chinese students",
    content: `Dear [Company Name] Team,

I am excited to apply for the online English teaching position, specifically working with Chinese students. Having taught Chinese learners for [X] years, I understand their unique learning needs and cultural background.

My experience includes:
• Teaching [specific age groups] Chinese students
• Specializing in [areas like pronunciation, grammar, conversation]
• Cultural sensitivity and understanding of Chinese learning styles
• Experience with [relevant platforms/methods]

I am committed to helping Chinese students achieve their English learning goals through engaging, culturally-aware instruction.

Best regards,
[Your Name]`,
    tags: ["Chinese market", "cultural", "specialized"]
  },
  {
    id: 3,
    title: "Interview Preparation Guide",
    type: "guide",
    description: "Complete guide for online teaching interview preparation",
    content: `# Online Teaching Interview Preparation Guide

## Before the Interview
- Test your technology (camera, microphone, internet)
- Prepare teaching materials and props
- Research the company and their teaching methodology
- Practice common ESL teaching techniques

## Common Interview Questions
1. "Tell us about your teaching experience"
2. "How do you handle difficult students?"
3. "Demonstrate a 5-minute lesson on [topic]"
4. "How do you adapt to different learning styles?"

## Demo Lesson Tips
- Keep it interactive and engaging
- Use visual aids and props
- Show energy and enthusiasm
- Include student participation activities
- Have a clear lesson structure

## Technical Requirements
- Stable internet connection (minimum 10 Mbps)
- Good lighting (face clearly visible)
- Professional background
- Clear audio quality

## Follow-up
- Send a thank you email within 24 hours
- Reference specific points from the interview
- Reiterate your interest and qualifications`,
    tags: ["interview", "preparation", "guide"]
  }
];

const resourceLinks = [
  {
    category: "Teaching Resources",
    links: [
      { title: "ESL Games and Activities", url: "https://www.eslgamesplus.com", description: "Free games for ESL learners" },
      { title: "Breaking News English", url: "https://breakingnewsenglish.com", description: "Current events lessons" },
      { title: "Busy Teacher", url: "https://busyteacher.org", description: "Worksheets and lesson plans" },
    ]
  },
  {
    category: "Professional Development",
    links: [
      { title: "TEFL.org", url: "https://www.tefl.org", description: "TEFL certification courses" },
      { title: "TESOL International", url: "https://www.tesol.org", description: "Professional development resources" },
      { title: "Cambridge English", url: "https://www.cambridgeenglish.org", description: "Teaching qualifications" },
    ]
  },
  {
    category: "Technology Tools",
    links: [
      { title: "Zoom for Education", url: "https://zoom.us/education", description: "Video conferencing platform" },
      { title: "Padlet", url: "https://padlet.com", description: "Collaborative digital bulletin board" },
      { title: "Kahoot!", url: "https://kahoot.com", description: "Interactive learning games" },
    ]
  }
];

export default function Resources() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: documents, isLoading } = useQuery({
    queryKey: ['/api/documents'],
  });

  const uploadDocumentMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest('POST', '/api/documents', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
      setIsUploadDialogOpen(false);
      toast({
        title: "Success",
        description: "Document uploaded successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to upload document",
        variant: "destructive",
      });
    },
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest('DELETE', `/api/documents/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
      toast({
        title: "Success",
        description: "Document deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete document",
        variant: "destructive",
      });
    },
  });

  const filteredTemplates = templateLibrary.filter(template => {
    const matchesSearch = template.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = selectedType === "all" || template.type === selectedType;
    return matchesSearch && matchesType;
  });

  const handleUpload = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const file = formData.get('file') as File;
    const name = formData.get('name') as string;
    const type = formData.get('type') as string;
    
    if (!file) {
      toast({
        title: "Error",
        description: "Please select a file to upload",
        variant: "destructive",
      });
      return;
    }

    if (!name || !type) {
      toast({
        title: "Error", 
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    // Send FormData directly to support file upload
    uploadDocumentMutation.mutate(formData);
  };

  const handleDeleteDocument = (id: string) => {
    if (confirm("Are you sure you want to delete this document?")) {
      deleteDocumentMutation.mutate(id);
    }
  };

  return (
    <div data-testid="resources-page">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground" data-testid="page-title">
            Resource Center
          </h1>
          <p className="text-muted-foreground">
            Manage your documents, templates, and teaching resources
          </p>
        </div>
        <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-upload">
              <Upload className="w-4 h-4 mr-2" />
              Upload Document
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload Document</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Document Name</label>
                <Input name="name" required data-testid="input-document-name" />
              </div>
              <div>
                <label className="text-sm font-medium">Type</label>
                <select 
                  name="type" 
                  required 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  data-testid="select-document-type"
                >
                  {documentTypes.map(type => (
                    <option key={type.id} value={type.id}>{type.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">File</label>
                <Input type="file" name="file" required data-testid="input-file" />
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsUploadDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={uploadDocumentMutation.isPending} data-testid="button-submit-upload">
                  {uploadDocumentMutation.isPending ? "Uploading..." : "Upload"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="documents" className="space-y-6">
        <TabsList>
          <TabsTrigger value="documents" data-testid="tab-documents">My Documents</TabsTrigger>
          <TabsTrigger value="templates" data-testid="tab-templates">Templates</TabsTrigger>
          <TabsTrigger value="links" data-testid="tab-links">Useful Links</TabsTrigger>
          <TabsTrigger value="guides" data-testid="tab-guides">Guides</TabsTrigger>
        </TabsList>

        <TabsContent value="documents">
          <Card>
            <CardHeader>
              <CardTitle>My Documents</CardTitle>
              <div className="flex space-x-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search documents..."
                    className="pl-9"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    data-testid="input-search-documents"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {documentTypes.map(type => {
                  const Icon = type.icon;
                  const count = Array.isArray(documents) ? documents.filter((doc: any) => doc.type === type.id).length : 0;
                  
                  return (
                    <Card key={type.id} className="cursor-pointer hover:shadow-md transition-shadow">
                      <CardContent className="pt-6 text-center">
                        <div className={cn("w-12 h-12 rounded-lg mx-auto mb-3 flex items-center justify-center", type.color)}>
                          <Icon className="h-6 w-6" />
                        </div>
                        <div className="font-medium text-sm">{type.label}</div>
                        <div className="text-xs text-muted-foreground">{count} files</div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {isLoading ? (
                <div className="text-center py-8">Loading documents...</div>
              ) : documents && Array.isArray(documents) && documents.length > 0 ? (
                <div className="space-y-3">
                  {documents.map((doc: any) => (
                    <div key={doc.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <File className="h-8 w-8 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{doc.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {documentTypes.find(t => t.id === doc.type)?.label} • 
                            {doc.fileSize ? ` ${Math.round(doc.fileSize / 1024)} KB` : ''} • 
                            {new Date(doc.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => window.open(`/api/documents/${doc.id}/download`, '_blank')}
                          data-testid={`button-download-${doc.id}`}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="text-destructive" 
                          onClick={() => handleDeleteDocument(doc.id)}
                          disabled={deleteDocumentMutation.isPending}
                          data-testid={`button-delete-${doc.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No documents yet</h3>
                  <p className="text-muted-foreground mb-4">Upload your first document to get started</p>
                  <Button onClick={() => setIsUploadDialogOpen(true)}>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Document
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <CardTitle>Template Library</CardTitle>
              <div className="flex space-x-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search templates..."
                    className="pl-9"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    data-testid="input-search-templates"
                  />
                </div>
                <select 
                  value={selectedType} 
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="px-3 py-2 border border-input rounded-md bg-background"
                  data-testid="select-template-type"
                >
                  <option value="all">All Types</option>
                  <option value="cover_letter">Cover Letters</option>
                  <option value="guide">Guides</option>
                </select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {filteredTemplates.map(template => (
                  <Card key={template.id} className="hover:shadow-md transition-shadow" data-testid={`template-${template.id}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-lg">{template.title}</CardTitle>
                          <p className="text-sm text-muted-foreground mt-1">
                            {template.description}
                          </p>
                        </div>
                        <div className="flex space-x-1">
                          <Button size="sm" variant="outline" data-testid={`button-copy-${template.id}`}>
                            <FileText className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline" data-testid={`button-download-template-${template.id}`}>
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex flex-wrap gap-1">
                          {template.tags.map(tag => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div className="bg-muted rounded-lg p-3 text-sm font-mono text-foreground max-h-32 overflow-hidden">
                        {template.content.substring(0, 200)}...
                      </div>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="mt-2 w-full" data-testid={`button-view-${template.id}`}>
                            View Full Template
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>{template.title}</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <p className="text-muted-foreground">{template.description}</p>
                            <div className="bg-muted rounded-lg p-4">
                              <pre className="whitespace-pre-wrap text-sm">{template.content}</pre>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="links">
          <div className="space-y-6">
            {resourceLinks.map(category => (
              <Card key={category.category}>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <LinkIcon className="w-5 h-5 mr-2" />
                    {category.category}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {category.links.map(link => (
                      <Card key={link.title} className="hover:shadow-md transition-shadow cursor-pointer" data-testid={`link-${link.title.replace(/\s+/g, '-').toLowerCase()}`}>
                        <CardContent className="pt-4">
                          <div className="flex items-start justify-between mb-2">
                            <h4 className="font-medium">{link.title}</h4>
                            <ExternalLink className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">{link.description}</p>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="w-full"
                            onClick={() => window.open(link.url, '_blank')}
                          >
                            Visit Site
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="guides">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BookOpen className="w-5 h-5 mr-2" />
                  Interview Preparation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-3 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Technical Setup</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Test camera and microphone quality</li>
                      <li>• Ensure stable internet connection</li>
                      <li>• Set up proper lighting</li>
                      <li>• Prepare backup internet option</li>
                    </ul>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Demo Lesson Tips</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Keep it interactive and engaging</li>
                      <li>• Use visual aids and props</li>
                      <li>• Show clear pronunciation</li>
                      <li>• Include error correction techniques</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="w-5 h-5 mr-2" />
                  Student Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-3 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Engagement Strategies</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Use student's name frequently</li>
                      <li>• Provide positive reinforcement</li>
                      <li>• Adapt to learning styles</li>
                      <li>• Keep lessons at appropriate pace</li>
                    </ul>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Cultural Sensitivity</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Understand cultural context</li>
                      <li>• Respect different learning styles</li>
                      <li>• Be patient with language barriers</li>
                      <li>• Use culturally appropriate examples</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Clock className="w-5 h-5 mr-2" />
                  Time Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-3 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Lesson Planning</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Prepare lessons in advance</li>
                      <li>• Have backup activities ready</li>
                      <li>• Time each lesson component</li>
                      <li>• Keep materials organized</li>
                    </ul>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Schedule Optimization</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Block similar time slots</li>
                      <li>• Account for time zone differences</li>
                      <li>• Build in break time</li>
                      <li>• Plan for peak hours</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MessageCircle className="w-5 h-5 mr-2" />
                  Communication Skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-3 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Clear Communication</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Speak slowly and clearly</li>
                      <li>• Use simple vocabulary</li>
                      <li>• Repeat important points</li>
                      <li>• Check for understanding</li>
                    </ul>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Non-verbal Communication</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Maintain eye contact with camera</li>
                      <li>• Use facial expressions</li>
                      <li>• Gesture appropriately</li>
                      <li>• Show enthusiasm</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
